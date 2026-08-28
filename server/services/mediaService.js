const axios = require('axios');
const FormData = require('form-data');
const os = require('os');
const path = require('path');
const fsp = require('fs/promises');
const ffmpeg = require('fluent-ffmpeg');
ffmpeg.setFfmpegPath(require('@ffmpeg-installer/ffmpeg').path);
const { whatsapp, groq } = require('../config');

/**
 * Download media from Meta WhatsApp Cloud API
 * @param {string} mediaId 
 * @returns {Promise<{buffer: Buffer, mimeType: string, extension: string}>}
 */
async function downloadMedia(mediaId) {
    if (!mediaId) return null;

    let attempts = 0;
    while (attempts < 3) {
        try {
            console.log(`[Media] 📥 Downloading media ${mediaId} (Attempt ${attempts + 1})...`);
            console.log(`[Media] 🔑 Token info: length=${(whatsapp.accessToken || '').length}, starts=${(whatsapp.accessToken || '').substring(0, 10)}`);

            // 1. Get the media URL from Meta
            const response = await axios.get(`https://graph.facebook.com/v19.0/${mediaId}`, {
                headers: { Authorization: `Bearer ${whatsapp.accessToken.trim()}` }
            });

            if (!response.data.url) throw new Error('No download URL found in Meta response');

            // 2. Download the actual file buffer
            const fileResponse = await axios.get(response.data.url, {
                headers: { Authorization: `Bearer ${whatsapp.accessToken.trim()}` },
                responseType: 'arraybuffer',
                timeout: 15000 // 15 seconds
            });

            console.log(`✅ [Media Success] ${fileResponse.data.length} bytes downloaded. Type: ${response.data.mime_type}`);

            return {
                buffer: Buffer.from(fileResponse.data),
                mimeType: response.data.mime_type,
                extension: response.data.mime_type?.split('/')[1]?.split(';')[0]?.trim() || 'bin'
            };
        } catch (error) {
            attempts++;
            const status = error.response?.status;
            const errorMsg = error.response?.data?.error?.message || error.message;

            console.error(`❌ [Media Error] Attempt ${attempts} failed: ${status} - ${errorMsg}`);

            if (status === 401) {
                console.error('🛑 [CRITICAL] 401 Unauthorized: Your WHATSAPP_ACCESS_TOKEN might be invalid or expired.');
                break;
            }

            if (attempts >= 3) throw error;
            await new Promise(r => setTimeout(r, 2000)); // Wait 2s before retry
        }
    }
}

// مزوّدات الرؤية (OCR) — كلاهما عبر OpenRouter. موديل Groq السابق (llama-4-scout) توقف تماماً
// من Groq (رصدنا 2026-08: "does not exist or you do not have access to it" — Groq ما عاد
// عندها أي موديل رؤية إطلاقاً بقائمة /v1/models)، فكان يفشل بصمت على كل صورة ويأخذ وقت
// الطلب الأول بلا فايدة قبل ما ينتقل للاحتياطي. مزوّد ثاني احتياطي إضافي بدل الاعتماد على
// مزوّد وحيد بعد الدرس اليوم.
// تحديث 2026-08-28: Nemotron-VL وGemma الاثنين انسحبوا من OpenRouter ("No endpoints found" /
// "Provider returned error" — تأكدنا من /api/v1/models إنه ما عاد فيه أي موديل بهالاسمين).
// استبدلناهم بموديلات مجانية تدعم صور وموجودة فعلياً حالياً على OpenRouter.
const VISION_PROVIDERS = [
    { name: 'OpenRouter-Ling', url: 'https://openrouter.ai/api/v1/chat/completions', key: () => process.env.OPENROUTER_API_KEY, model: 'inclusionai/ling-3.0-flash-fin:free' },
    { name: 'OpenRouter-Inkling', url: 'https://openrouter.ai/api/v1/chat/completions', key: () => process.env.OPENROUTER_API_KEY, model: 'thinkingmachines/inkling:free' },
];

/**
 * فحص جودة تفريغ Whisper من بيانات المقاطع (verbose_json).
 * Whisper لما يسمع صوت غير واضح (ضجيج/صمت/تشويش) يرجّع نصاً «مهلوَساً» متماسك اللغة
 * لكنه غير حقيقي — وهاد النص كان يوصل للمصنّف فيُقرأ كشكوى بالغلط.
 * بدل التخمين على النص نفسه، نستعمل مؤشرات ثقة Whisper القياسية:
 *  - avg_logprob: متوسط لوغاريتم الاحتمال. أقل من -1.0 ≈ تفريغ غير موثوق.
 *  - no_speech_prob: احتمال عدم وجود كلام. أعلى من 0.6 ≈ صمت/ضجيج.
 *  - compression_ratio: أعلى من 2.4 ≈ تكرار (هلوسة نمطية).
 * @returns {boolean} true إذا كان التفريغ موثوقاً بما يكفي للتحليل.
 */
function isTranscriptionReliable(segments) {
    if (!Array.isArray(segments) || segments.length === 0) return true; // لا بيانات مقاطع → لا نحجب

    // متوسط avg_logprob مرجّح بطول كل مقطع (المقاطع الطويلة أهم)
    let weightedLogprob = 0, totalDur = 0, maxNoSpeech = 0, maxCompression = 0;
    for (const s of segments) {
        const dur = Math.max(0.1, (s.end ?? 0) - (s.start ?? 0));
        if (typeof s.avg_logprob === 'number') { weightedLogprob += s.avg_logprob * dur; totalDur += dur; }
        if (typeof s.no_speech_prob === 'number') maxNoSpeech = Math.max(maxNoSpeech, s.no_speech_prob);
        if (typeof s.compression_ratio === 'number') maxCompression = Math.max(maxCompression, s.compression_ratio);
    }
    const meanLogprob = totalDur > 0 ? weightedLogprob / totalDur : 0;

    const reliable = meanLogprob >= -1.0 && maxNoSpeech <= 0.6 && maxCompression <= 2.4;
    if (!reliable) {
        console.warn(`⚠️ [Whisper] Low-confidence transcription rejected — avg_logprob=${meanLogprob.toFixed(2)}, no_speech=${maxNoSpeech.toFixed(2)}, compression=${maxCompression.toFixed(2)}`);
    }
    return reliable;
}

/**
 * تحويل الصوت لنص عبر Groq Whisper (مجاني، ممتاز للهجة الفلسطينية).
 * @param {object} options
 *   - gate (افتراضي true): بوابة ثقة — يرجّع نصاً فارغاً إذا كان التفريغ منخفض الثقة
 *     (صوت عميل غير واضح) حتى لا يُصنَّف كشكوى بالغلط.
 *     تُطفأ (gate=false) لإملاء الموظف: نرجّع النص الخام دائماً لأنه يراجعه قبل الإرسال.
 */
async function transcribeAudioWithGroq(buffer, mimeType, options = {}) {
    const { gate = true } = options;
    if (!groq.apiKey) {
        console.warn('⚠️ [Groq] Missing GROQ_API_KEY — audio transcription skipped.');
        return '';
    }
    try {
        const ext = (mimeType.split('/')[1] || 'ogg').split(';')[0].trim();
        const form = new FormData();
        form.append('file', buffer, { filename: `audio.${ext}`, contentType: mimeType.split(';')[0].trim() });
        form.append('model', 'whisper-large-v3');
        form.append('language', 'ar');
        // verbose_json يرجّع المقاطع مع مؤشرات الثقة (avg_logprob / no_speech_prob)
        form.append('response_format', 'verbose_json');

        console.log('[Groq] 🎤 Transcribing audio with Whisper...');
        const r = await axios.post('https://api.groq.com/openai/v1/audio/transcriptions', form, {
            headers: { ...form.getHeaders(), Authorization: `Bearer ${groq.apiKey}` },
            timeout: 60000
        });
        const text = (r.data?.text || '').trim();

        // بوابة الثقة: صوت غير واضح → نرجّعه فارغاً فيتعامل معه المسار كـ«صوت غير مفهوم»
        // (يطمئن العميل ويحوّل بلطف، بلا تعليم المحادثة «سلبي» أو «شكوى»)
        if (gate && !isTranscriptionReliable(r.data?.segments)) {
            return '';
        }

        console.log(`✅ [Groq Success] Transcribed length: ${text.length}`);
        return text;
    } catch (e) {
        console.error('❌ [Groq Error]:', e.response?.status, e.response?.data?.error?.message || e.message);
        return '';
    }
}

/**
 * Process media for Transcription (audio) or OCR (image).
 *  - الصوت → Groq Whisper (مجاني)
 *  - الصورة → Groq Vision (أساسي) ثم OpenRouter (احتياطي)
 */
async function processMediaWithGemini(buffer, mimeType, type = 'audio') {
    try {
        // ── الصوت: عبر Groq Whisper المجاني ──
        if (type === 'audio') {
            return await transcribeAudioWithGroq(buffer, mimeType);
        }

        // ── الصورة: OCR عبر مزوّدات رؤية متعددة (Groq ثم OpenRouter) ──
        const cleanMimeType = mimeType.split(';')[0].trim();
        const base64Data = buffer.toString('base64');
        // نطلب التركيز على النص الأحمر تحديداً لأنه غالباً رسالة الخطأ على شاشة الصراف/نقطة
        // البيع (سبب المشكلة الفعلي) وسط نص أسود كثير (إيصال/تعليمات) قد يشتّت الموديل عنه.
        const prompt = "استخرج كل النص المكتوب في هذه الصورة بدقة. إذا كان فيها نص ملوّن بالأحمر (عادة رسالة خطأ على شاشة صراف آلي أو نقطة بيع)، ابدأ به أولاً لأنه غالباً سبب المشكلة، ثم أكمل بباقي النص. اكتب النص فقط دون أي شرح. إذا لم يوجد نص مكتوب قل [لا يوجد نص].";
        const mediaContent = {
            type: "image_url",
            image_url: { url: `data:${cleanMimeType};base64,${base64Data}` }
        };

        console.log(`[OCR] 🧠 Processing image content... MIME: ${cleanMimeType}`);

        let lastErr = null;
        for (const provider of VISION_PROVIDERS) {
            const apiKey = provider.key();
            if (!apiKey) continue;
            try {
                const response = await axios.post(provider.url, {
                    model: provider.model,
                    messages: [
                        { role: "user", content: [{ type: "text", text: prompt }, mediaContent] }
                    ]
                }, {
                    headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
                    // مهلة قصيرة نسبياً: لو المزوّد الأول بطيء/معلّق ننتقل للثاني بسرعة بدل ما ننتظره
                    // لآخر لحظة (كانت 45 ثانية لكل مزوّد بالتتابع → حتى 90 ثانية بأسوأ حالة على الصور).
                    timeout: 18000
                });

                const result = response.data.choices?.[0]?.message?.content || "";
                if (result) {
                    console.log(`✅ [OCR Success] ${provider.name} / ${provider.model}, length: ${result.length}`);
                    return result;
                }
            } catch (e) {
                lastErr = e;
                console.warn(`⚠️ [OCR ${provider.name}] failed: ${e.response?.data?.error?.message || e.message}`);
            }
        }

        console.error(`❌ All OCR providers failed:`, lastErr?.response?.data?.error?.message || lastErr?.message);
        return '';
    } catch (e) {
        console.error(`❌ Media Processing Error:`, e.response?.data || e.message);
        return '';
    }
}

// أصوات Orpheus عربي (Groq/canopylabs) — "lulwa" اختيار المستخدم بعد تجربة الأصوات الستة المتاحة.
// الموديل الإنجليزي مو مفعّل حالياً (يحتاج قبول شروط منفصل) — نكتفي بالعربي فقط.
const TTS_VOICE = { ar: 'lulwa' };

/**
 * تحويل نص لصوت (TTS) عبر Groq/Orpheus، ثم تحويل الناتج من WAV (الصيغة الوحيدة المدعومة من
 * Groq حالياً) إلى OGG/Opus — صيغة الفويس نوت الأصلية بواتساب (بعكسها بيوصل كملف مرفق عادي
 * مش كفويس نوت). فشل التوليد يرجّع null بصمت — رد صوتي إضافة على النص، مش بديل عنه.
 */
async function synthesizeSpeech(text, lang = 'ar') {
    const voice = TTS_VOICE[lang];
    if (!voice || !groq.apiKey || !text) return null;

    let wavPath, oggPath;
    try {
        const r = await axios.post('https://api.groq.com/openai/v1/audio/speech', {
            model: 'canopylabs/orpheus-arabic-saudi',
            input: text.slice(0, 1000),
            voice,
            response_format: 'wav'
        }, {
            headers: { Authorization: `Bearer ${groq.apiKey}`, 'Content-Type': 'application/json' },
            responseType: 'arraybuffer',
            timeout: 30000
        });

        const tmpId = `tts_${Date.now()}_${Math.random().toString(36).slice(2)}`;
        wavPath = path.join(os.tmpdir(), `${tmpId}.wav`);
        oggPath = path.join(os.tmpdir(), `${tmpId}.ogg`);
        await fsp.writeFile(wavPath, Buffer.from(r.data));

        await new Promise((resolve, reject) => {
            ffmpeg(wavPath)
                .audioCodec('libopus')
                .audioChannels(1)
                .format('ogg')
                .on('error', reject)
                .on('end', resolve)
                .save(oggPath);
        });

        const oggBuffer = await fsp.readFile(oggPath);
        console.log(`✅ [TTS] Synthesized ${text.length} chars → ${oggBuffer.length} bytes (ogg/opus).`);
        return { buffer: oggBuffer, mimeType: 'audio/ogg; codecs=opus' };
    } catch (e) {
        console.error('❌ [TTS] Synthesis failed:', e.response?.data ? Buffer.from(e.response.data).toString() : e.message);
        return null;
    } finally {
        if (wavPath) fsp.unlink(wavPath).catch(() => {});
        if (oggPath) fsp.unlink(oggPath).catch(() => {});
    }
}

module.exports = { downloadMedia, processMediaWithGemini, transcribeAudioWithGroq, synthesizeSpeech };
