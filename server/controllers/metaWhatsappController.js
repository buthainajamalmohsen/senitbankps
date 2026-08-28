const { whatsapp, supabase } = require('../config');
const { processMessageWithAI } = require('../services/aiService');
const { assignAgent } = require('../services/routingService');
const { downloadMedia, processMediaWithGemini } = require('../services/mediaService');

// In-memory deduplication: tracks WhatsApp message IDs seen in the last 10 minutes
const seenMessageIds = new Map();
setInterval(() => {
    const cutoff = Date.now() - 10 * 60 * 1000;
    for (const [id, ts] of seenMessageIds) {
        if (ts < cutoff) seenMessageIds.delete(id);
    }
}, 5 * 60 * 1000);

// قفل لمنع توليد ردّين آليين متزامنين لنفس المحادثة (يسدّ ثغرة السباق قبل الحفظ في DB)
const autoReplyInProgress = new Set();

const verifyWebhook = (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    if (mode === 'subscribe' && token === whatsapp.verifyToken) res.status(200).send(challenge);
    else res.sendStatus(403);
};

const handleIncomingMessage = async (req, res) => {
    try {
        const body = req.body;
        console.log('📬 [Incoming WhatsApp]:', JSON.stringify(body, null, 2));

        const entry = body.entry?.[0];
        const changes = entry?.changes?.[0];
        const value = changes?.value;
        const message = value?.messages?.[0];

        if (!message) return res.sendStatus(200);

        // Deduplication: Meta retries the same message ID on delivery failure
        if (message.id) {
            if (seenMessageIds.has(message.id)) {
                console.log(`⚠️ [Dedup] Duplicate WhatsApp message ${message.id} — ignored.`);
                return res.sendStatus(200);
            }
            seenMessageIds.set(message.id, Date.now());
        }

        const senderPhone = message.from;
        // طابع الإرسال الأصلي من ميتا (ثانية الإرسال الحقيقية) — يُستخدم للحفظ وللكشف عن إعادة التسليم
        const originalSentAt = message.timestamp
            ? new Date(Number(message.timestamp) * 1000)
            : new Date();
        let displayContent = '';
        let mediaInfo = null;

        if (message.type === 'text') {
            displayContent = message.text.body;
        } else if (message.type === 'image') {
            displayContent = '[صورة]';
            mediaInfo = { type: 'image', media_id: message.image.id };
        } else if (message.type === 'audio' || message.type === 'voice') {
            displayContent = '[رسالة صوتية]';
            const mediaId = message.audio ? message.audio.id : message.voice.id;
            const mime = (message.audio || message.voice).mime_type;
            mediaInfo = { type: 'audio', media_id: mediaId, mime_type: mime };
        } else if (message.type === 'sticker') {
            // الملصق (webp) يُحفظ ويُعرض في اللوحة كباقي الوسائط، والبوت يرد عليه ردّاً ودياً (بلا تفريغ نص)
            displayContent = '[ملصق]';
            mediaInfo = { type: 'sticker', media_id: message.sticker.id, mime_type: message.sticker.mime_type };
        } else {
            return res.sendStatus(200); // Ignore other msg types
        }

        // Dedup طبقة ثانية دائمة عبر قاعدة البيانات: الذاكرة أعلاه تُمسح مع كل إعادة تشغيل
        // للسيرفر، وميتا تعيد إرسال الـ webhooks غير المؤكدة لساعات — نفس النص بنفس طابع
        // الإرسال الأصلي لنفس العميل = رسالة عولجت سابقاً، نتجاهلها ولا نرد عليها من جديد.
        if (message.timestamp && displayContent) {
            const { data: dupe } = await supabase
                .from('conversation_messages')
                .select('id, conversations!inner(customer_phone)')
                .eq('conversations.customer_phone', senderPhone)
                .eq('sender_type', 'customer')
                .eq('content', displayContent)
                .eq('sent_at', originalSentAt.toISOString())
                .limit(1);
            if (dupe && dupe.length > 0) {
                console.log(`⚠️ [Dedup-DB] Redelivered WhatsApp message from ${senderPhone} — ignored.`);
                return res.sendStatus(200);
            }
        }

        // 0. استبيان الرضا (CSAT): إذا كانت الرسالة رد تقييم على استبيان معلّق،
        //    نلتقطها هنا قبل منطق الجلسات حتى لا تفتح محادثة جديدة أو تمر على البوت.
        if (message.type === 'text') {
            const { tryCaptureCsatReply } = require('../services/csatService');
            const captured = await tryCaptureCsatReply(senderPhone, displayContent);
            if (captured) return res.sendStatus(200);
        }

        // 1. جلسة المحادثة = 10 دقائق: نكمّل نفس الجلسة فقط إذا آخر نشاط ضمن النافذة،
        //    وإلا نفتح جلسة جديدة نظيفة (القرار يعتمد على الجديد مش القديم).
        const SESSION_WINDOW_MS = 10 * 60 * 1000;

        const { data: lastConv } = await supabase
            .from('conversations')
            .select('*')
            .eq('customer_phone', senderPhone)
            .neq('status', 'archived')
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        let conversation = null;
        // محادثة انتهت دورة تقييمها (CSAT) = جلسة منتهية: لا نستأنفها أبداً، بل نفتح جلسة/محادثة
        // جديدة نظيفة على نفس الرقم مهما كانت قريبة زمنياً — سواء قيّم العميل (csat_score)
        // أو تجاهل الاستبيان حتى أُقفل تلقائياً (csat_no_response).
        const csatSessionEnded = Boolean(lastConv?.metadata?.csat_score || lastConv?.metadata?.csat_no_response);
        if (lastConv && !csatSessionEnded) {
            const { data: lastMsg } = await supabase
                .from('conversation_messages')
                .select('sent_at')
                .eq('conversation_id', lastConv.id)
                .order('sent_at', { ascending: false })
                .limit(1)
                .maybeSingle();

            const lastActivity = lastMsg?.sent_at
                ? new Date(lastMsg.sent_at).getTime()
                : new Date(lastConv.created_at).getTime();

            if (Date.now() - lastActivity <= SESSION_WINDOW_MS) {
                conversation = lastConv; // ضمن نافذة 10 دقائق → نفس الجلسة
                if (conversation.status === 'resolved') {
                    await supabase.from('conversations').update({ status: 'open' }).eq('id', conversation.id);
                    conversation.status = 'open';
                }
            }
            // غير هيك: نترك conversation = null لتُفتح جلسة جديدة بالأسفل
        }

        // التصعيد يبقى سارياً عبر الجلسات: إذا حوّل البوت هذا العميل لموظف خلال آخر 12 ساعة،
        // يظل البوت مطفياً على الجلسات الجديدة أيضاً (بدل ما يرجع يرحّب كأنه ما صار شي)
        // ويُحجب عنه كذلك الرد الآلي القديم للرسائل السلبية.
        const ESCALATION_COOLDOWN_MS = 12 * 60 * 60 * 1000;
        const { data: lastEscalated } = await supabase
            .from('conversations')
            .select('updated_at')
            .eq('customer_phone', senderPhone)
            .eq('bot_escalated', true)
            .order('updated_at', { ascending: false })
            .limit(1)
            .maybeSingle();
        const escalatedRecently = Boolean(lastEscalated &&
            Date.now() - new Date(lastEscalated.updated_at).getTime() < ESCALATION_COOLDOWN_MS);

        if (!conversation) {
            const assignedAgentId = await assignAgent();

            // تشغيل البوت تلقائياً على المحادثات الجديدة إذا كان الإعداد العام مفعّلاً
            let autoStartBot = false;
            const { data: botSettings } = await supabase
                .from('system_settings').select('value').eq('key', 'bot_settings').maybeSingle();
            if (botSettings?.value?.enabled) autoStartBot = true;
            if (escalatedRecently) {
                autoStartBot = false;
                console.log(`🤝 [Bot] ${senderPhone} escalated recently — bot stays off for the new session.`);
            }

            const { data: newConv, error: insertError } = await supabase.from('conversations').insert({
                user_id: assignedAgentId,
                customer_name: value?.contacts?.[0]?.profile?.name || 'WhatsApp User',
                customer_phone: senderPhone,
                channel: 'whatsapp',
                status: 'open',
                sentiment: null,
                bot_enabled: autoStartBot
            }).select().single();
            if (insertError) throw insertError;
            conversation = newConv;
        }

        const { data: savedMsg, error: msgError } = await supabase.from('conversation_messages').insert({
            conversation_id: conversation.id,
            content: displayContent,
            sender_type: 'customer',
            sender_name: conversation.customer_name || 'Customer',
            media_type: mediaInfo?.type,
            media_id: mediaInfo?.media_id,
            sent_at: originalSentAt // طابع الإرسال الحقيقي من ميتا (يغذي أيضاً كشف إعادة التسليم أعلاه)
        }).select().single();

        if (msgError) throw msgError;

        // Respond OK immediately to avoid Meta retries
        res.sendStatus(200);

        // 2. Background Processing (Parallel & Robust)
        (async () => {
            try {
                let textToAnalyze = displayContent;
                if (mediaInfo && savedMsg) {
                    console.log(`[Processor] 🔍 Starting background work for msg ${savedMsg.id}`);

                    // Added a small delay before download to allow Meta to sync
                    await new Promise(r => setTimeout(r, 2000));

                    const media = await downloadMedia(mediaInfo.media_id);
                    if (media) {
                        const fileName = `${mediaInfo.type}_${Date.now()}_${savedMsg.id.substring(0, 8)}.${media.extension}`;

                        console.log(`[Storage] 📦 Uploading media to Supabase: ${fileName}...`);
                        const { error: uploadError } = await supabase.storage
                            .from('message-media')
                            .upload(fileName, media.buffer, { contentType: media.mimeType, upsert: true });

                        if (!uploadError) {
                            const { data: urlData } = supabase.storage.from('message-media').getPublicUrl(fileName);
                            const mediaUrl = urlData.publicUrl;
                            console.log(`✅ [Storage Success] URL: ${mediaUrl}`);

                            await supabase.from('conversation_messages')
                                .update({ media_url: mediaUrl })
                                .eq('id', savedMsg.id);

                            // الملصق ما فيه نص نفرّغه — نكتفي بعرضه. الصورة/الصوت نفرّغهما بـ Gemini.
                            if (mediaInfo.type !== 'sticker') {
                                // OCR or Transcription with Gemini
                                textToAnalyze = await processMediaWithGemini(media.buffer, media.mimeType, mediaInfo.type);

                                if (textToAnalyze && textToAnalyze.trim()) {
                                    console.log(`✅ [AI Gemini] Transcribed: ${textToAnalyze.substring(0, 50)}...`);
                                    await supabase.from('conversation_messages')
                                        .update({ transcription: textToAnalyze })
                                        .eq('id', savedMsg.id);
                                } else {
                                    console.warn('⚠️ [AI Gemini] No text found in media.');
                                }
                            }
                        } else {
                            console.error('❌ [Storage Error] Failed to upload media:', uploadError.message);
                        }
                    } else {
                        console.error('❌ [Processor Error] Media download returned NULL.');
                    }
                }

                // Final Step: AI Sentiment/Category Analysis
                let aiResult = null;
                const isPlaceholder = textToAnalyze === '[رسالة صوتية]' || textToAnalyze === '[صورة]' || textToAnalyze === '[ملصق]';
                const isNoContent = !textToAnalyze || textToAnalyze === '[صمت]' || textToAnalyze === '[لا يوجد نص]';

                if (textToAnalyze && !isPlaceholder && !isNoContent) {
                    console.log(`[AI] 🧠 Final Analysis for: ${textToAnalyze.substring(0, 50)}...`);
                    aiResult = await processMessageWithAI(conversation.id, textToAnalyze, senderPhone, !!mediaInfo);
                } else if (message.type === 'text') {
                    aiResult = await processMessageWithAI(conversation.id, displayContent, senderPhone);
                } else {
                    // Gemini فشل في استخراج النص من الميديا — نحلل بناءً على نوع الرسالة كـ fallback
                    console.warn('[AI] ⚠️ No text extracted from media. Using media-type fallback.');
                    await supabase.from('conversations')
                        .update({ sentiment: 'neutral', category: mediaInfo?.type === 'image' ? 'خدمات إلكترونية' : 'استفسارات عامة' })
                        .eq('id', conversation.id);
                }

                // --- الشات بوت المعرفي: يرد لحاله إذا كان مفعّلاً لهالمحادثة ---
                // نقرأ الحالة الحديثة لأن الموظف قد يكون شغّل/طفّى البوت بعد إنشاء المحادثة.
                const { data: convFlags } = await supabase
                    .from('conversations')
                    .select('bot_enabled, bot_escalated')
                    .eq('id', conversation.id)
                    .maybeSingle();

                if (convFlags?.bot_enabled) {
                    const { scheduleBotTurn, escalateImageUnclear, handleUnclearAudio, handleSticker, handleResponseCodeImage, detectMobileNumberChangeError, handleMobileNumberChangeError } = require('../services/botService');
                    const { resolveCustomerLang } = require('../services/memoryService');

                    // صورة (إيصال صراف/نقطة بيع) نجح تفريغ نصها ولقينا فيها كود استجابة معروف
                    // (ISO 8583) → رد مباشر بشرح الكود بدل المسار العادي (LLM/قاعدة المعرفة).
                    if (mediaInfo?.type === 'image' && textToAnalyze && !isPlaceholder && !isNoContent) {
                        const { detectResponseCode } = require('../services/responseCodeService');
                        const code = detectResponseCode(textToAnalyze);
                        if (code) {
                            // اللغة المحفوظة للعميل، مش كشفها من نص OCR (قد يكون كود/مصطلح إنجليزي
                            // على شاشة الصراف حتى لو العميل بيحكي عربي فعلياً).
                            const lang = await resolveCustomerLang(senderPhone, textToAnalyze);
                            await handleResponseCodeImage(conversation.id, senderPhone, code, lang);
                            return;
                        }

                        // صورة سكرين شوت لشاشة "تغيير رقم الموبايل" مع خطأ "Mobile number is invalid"
                        // → رد فوري ثابت بخطوات التغيير الصحيحة بدل المسار العادي.
                        if (detectMobileNumberChangeError(textToAnalyze)) {
                            const lang = await resolveCustomerLang(senderPhone, textToAnalyze);
                            await handleMobileNumberChangeError(conversation.id, senderPhone, lang);
                            return;
                        }
                        // ما لقينا نمط معروف → نكمل بالمسار العادي (تحليل الصورة عموماً) بالأسفل
                    }

                    // ميديا فشل تفريغها (صوت/صورة بلا نص) → البوت ما بقدر يقراها
                    if (mediaInfo && (isPlaceholder || isNoContent)) {
                        // صوت غير واضح (تفريغ محجوب لثقة واطية) → اطلب إعادة التسجيل/الكتابة، وبعد محاولتين صعّد
                        if (mediaInfo.type === 'audio') {
                            await handleUnclearAudio(conversation.id, senderPhone);
                            return;
                        }
                        // ملصق → رد ودّي يطلب رسالة نصية، بلا تصعيد (الملصق عادةً مزحة مش طلب حقيقي)
                        if (mediaInfo.type === 'sticker') {
                            await handleSticker(conversation.id, senderPhone);
                            return;
                        }
                        // صورة بلا نص واضح → يطمئن العميل ويصعّد لموظف مختص، بلغته الفعلية المحفوظة
                        const lang = await resolveCustomerLang(senderPhone, displayContent);
                        await escalateImageUnclear(conversation.id, senderPhone, lang);
                        return;
                    }

                    // نجدول الرد بدل الرد الفوري: لو وصلت رسالة تانية بنفس المحادثة خلال ثواني (رشقة
                    // فويسات متتالية مثلاً)، البوت بينتظر تهدأ الرشقة ويرد مرة وحدة على المحتوى المجمّع
                    // — بدل ردّين منفصلين ممكن يتزاحموا أو يظهر ترتيبهم مقلوب.
                    scheduleBotTurn({
                        conversationId: conversation.id,
                        customerPhone: senderPhone,
                        text: textToAnalyze,
                        // قرار البوت يعتمد على مشاعر الرسالة الحالية، مش تاريخ المحادثة كله
                        sentiment: aiResult?.messageSentiment ?? aiResult?.sentiment,
                        category: aiResult?.category,
                        messageSentAt: savedMsg?.sent_at, // للترتيب داخل الرشقة وللـ debounce القديم إذا رسالة وحيدة
                        isMedia: !!mediaInfo, // صورة/صوت مفرّغ → نتخطى فحوص العبث ونعامله كطلب حقيقي
                        isVoiceMessage: mediaInfo?.type === 'audio' // فويس ← نرفق رد صوتي مع النص
                    });
                    return; // البوت تكفّل بالرد — لا نشغّل الرد الآلي القديم
                }

                // --- ميزة الرد التلقائي للرسائل السلبية (للمحادثات بدون بوت) ---
                // لا يعمل أبداً بعد تحويل العميل لموظف: وعدنا العميل بإنسان،
                // فلا نرسل له رداً آلياً ثانياً بشخصية مختلفة.
                if (convFlags?.bot_escalated || escalatedRecently) {
                    console.log('🛑 [Auto Reply] Skipped — conversation escalated to a human.');
                    // إشعار استلام واحد (لكل تصعيد) يطمئن العميل أن الموظف مطّلع وقادم —
                    // حتى لا تقابَل أسئلته بعد التصعيد بالصمت التام
                    try {
                        const { sendEscalationAck } = require('../services/botService');
                        const { resolveCustomerLang } = require('../services/memoryService');
                        // اللغة المحفوظة للعميل أولاً — نص وسائط (OCR/تفريغ) ممكن يضلّل الكشف اللحظي
                        const lang = await resolveCustomerLang(senderPhone, textToAnalyze || displayContent);
                        await sendEscalationAck(conversation.id, senderPhone, lang);
                    } catch (e) {
                        console.warn('⚠️ [Escalation Ack] failed:', e.message);
                    }
                } else if ((aiResult?.messageSentiment ?? aiResult?.sentiment) === 'negative') {
                    const { data: settingsData } = await supabase.from('system_settings').select('value').eq('key', 'auto_reply_settings').maybeSingle();
                    
                    if (settingsData && settingsData.value && settingsData.value.enabled) {
                        console.log(`⏳ [Auto Reply] Negative sentiment detected. Waiting 15 seconds before replying...`);
                        
                        setTimeout(async () => {
                            try {
                                // ألغِ الرد التلقائي إذا وُجد أي رد (يدوي أو آلي) بعد هذه الرسالة.
                                // الردود تُحفظ كـ 'employee'، لذا نفحص أي رسالة ليست من العميل —
                                // هذا يمنع تكرار الردود الآلية ويحترم رد الموظف اليدوي.
                                const { data: newerReplies } = await supabase
                                    .from('conversation_messages')
                                    .select('id')
                                    .eq('conversation_id', conversation.id)
                                    .neq('sender_type', 'customer')
                                    .gt('sent_at', savedMsg.sent_at)
                                    .limit(1);

                                if ((!newerReplies || newerReplies.length === 0) && !autoReplyInProgress.has(conversation.id)) {
                                    autoReplyInProgress.add(conversation.id);
                                    try {
                                        console.log(`🤖 [Auto Reply] No reply within 15s. Generating auto-reply...`);
                                        const { generateAutoReply } = require('../services/aiService');
                                        await generateAutoReply(conversation.id, senderPhone);
                                    } finally {
                                        autoReplyInProgress.delete(conversation.id);
                                    }
                                } else {
                                    console.log(`🛑 [Auto Reply] Canceled. A reply already exists or is in progress.`);
                                }
                            } catch(e) {
                                console.error('Error in auto-reply timeout:', e);
                            }
                        }, 15000);
                    }
                }
            } catch (err) {
                console.error('[Fatal Background Error]:', err.message);
                // Ensure conversation doesn't stay "Processing" forever
                await supabase.from('conversations').update({ sentiment: 'neutral' }).eq('id', conversation.id);
            }
        })();
    } catch (err) {
        console.error('❌ Controller Error:', err.message);
        res.sendStatus(200);
    }
};

const sendMessage = async (req, res) => {
    try {
        const { sendWhatsAppMessage } = require('../services/whatsappService');
        const replyingUserId = req.user?.id;
        await sendWhatsAppMessage(req.body.to, req.body.message, req.body.conversationId, req.body.senderName, replyingUserId);

        // تدخّل بشري: أي رد يدوي من موظف يوقف البوت تلقائياً لهالمحادثة
        if (req.body.conversationId) {
            await supabase.from('conversations')
                .update({ bot_enabled: false })
                .eq('id', req.body.conversationId);
        }

        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: error.message }); }
};

const getMedia = async (req, res) => {
    try {
        const media = await downloadMedia(req.params.mediaId);
        if (!media) return res.status(404).send('File not found at Meta');
        res.setHeader('Content-Type', media.mimeType);
        res.send(media.buffer);
    } catch (error) { res.status(500).send('Error'); }
};

module.exports = { verifyWebhook, handleIncomingMessage, sendMessage, getMedia };
