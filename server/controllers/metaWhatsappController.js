const { whatsapp, supabase } = require('../config');
const { processMessageWithAI } = require('../services/aiService');
const { assignAgent } = require('../services/routingService');
const { downloadMedia, processMediaWithGemini } = require('../services/mediaService');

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

        const senderPhone = message.from;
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
        } else {
            return res.sendStatus(200); // Ignore other msg types
        }

        // 1. Initial Msg Logic
        let { data: conversation } = await supabase.from('conversations').select('*').eq('customer_phone', senderPhone).eq('status', 'open').maybeSingle();

        if (!conversation) {
            const assignedAgentId = await assignAgent();
            const { data: newConv, error: insertError } = await supabase.from('conversations').insert({
                user_id: assignedAgentId,
                customer_name: value?.contacts?.[0]?.profile?.name || 'WhatsApp User',
                customer_phone: senderPhone,
                channel: 'whatsapp',
                status: 'open',
                sentiment: null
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
            sent_at: new Date()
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
                        } else {
                            console.error('❌ [Storage Error] Failed to upload media:', uploadError.message);
                        }
                    } else {
                        console.error('❌ [Processor Error] Media download returned NULL.');
                    }
                }

                // Final Step: AI Sentiment/Category Analysis
                if (textToAnalyze && textToAnalyze !== '[رسالة صوتية]' && textToAnalyze !== '[صورة]') {
                    console.log(`[AI] 🧠 Final Analysis for: ${textToAnalyze.substring(0, 30)}...`);
                    await processMessageWithAI(conversation.id, textToAnalyze, senderPhone);
                } else if (message.type === 'text') {
                    await processMessageWithAI(conversation.id, displayContent, senderPhone);
                } else {
                    // Fail-safe: if no text could be extracted, set a default to finish "Processing" status
                    console.warn('[AI] ⚠️ No text found. Setting neutral default.');
                    await supabase.from('conversations').update({ sentiment: 'neutral', category: 'غير ذلك' }).eq('id', conversation.id);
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
        await sendWhatsAppMessage(req.body.to, req.body.message, req.body.conversationId, req.body.senderName);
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
