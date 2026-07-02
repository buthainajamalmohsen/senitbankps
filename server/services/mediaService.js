const axios = require('axios');
const FormData = require('form-data');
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

// مزوّدات الرؤية (OCR) بالترتيب: Groq (أساسي) ثم OpenRouter (احتياطي)
const VISION_PROVIDERS = [
    { name: 'Groq', url: 'https://api.groq.com/openai/v1/chat/completions', key: () => groq.apiKey, model: 'meta-llama/llama-4-scout-17b-16e-instruct' },
    { name: 'OpenRouter', url: 'https://openrouter.ai/api/v1/chat/completions', key: () => process.env.OPENROUTER_API_KEY, model: 'nvidia/nemotron-nano-12b-v2-vl:free' },
];

/**
 * تحويل الصوت لنص عبر Groq Whisper (مجاني، ممتاز للهجة الفلسطينية)
 */
async function transcribeAudioWithGroq(buffer, mimeType) {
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

        console.log('[Groq] 🎤 Transcribing audio with Whisper...');
        const r = await axios.post('https://api.groq.com/openai/v1/audio/transcriptions', form, {
            headers: { ...form.getHeaders(), Authorization: `Bearer ${groq.apiKey}` },
            timeout: 60000
        });
        const text = (r.data?.text || '').trim();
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
        const prompt = "استخرج كل النص المكتوب في هذه الصورة بدقة. اكتب النص فقط دون أي شرح. إذا لم يوجد نص مكتوب قل [لا يوجد نص].";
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
                    timeout: 45000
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

module.exports = { downloadMedia, processMediaWithGemini, transcribeAudioWithGroq };
