const { whatsapp, supabase, defaultAgentId } = require('../config');
const { processMessageWithAI } = require('../services/aiService');
const { assignAgent } = require('../services/routingService');

// Verify Webhook (Meta GET request)
const verifyWebhook = (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode && token) {
        if (mode === 'subscribe' && token === whatsapp.verifyToken) {
            console.log('WEBHOOK_VERIFIED');
            res.status(200).send(challenge);
        } else {
            res.sendStatus(403);
        }
    }
};

const { downloadMedia, performOCR, transcribeAudio } = require('../services/mediaService');

// Handle Incoming Messages (Meta POST request)
const handleIncomingMessage = async (req, res) => {
    try {
        const body = req.body;
        console.log('--- Incoming Webhook Body ---');
        console.log(JSON.stringify(body, null, 2));
        console.log('---------------------------');

        if (body.object === 'whatsapp_business_account') {
            if (body.entry && body.entry[0].changes && body.entry[0].changes[0].value.messages) {
                const message = body.entry[0].changes[0].value.messages[0];
                const senderPhone = message.from;
                let displayContent = '';
                let aiAnalysisText = '';
                let mediaInfo = null;

                // Handle Different Message Types
                if (message.type === 'text') {
                    displayContent = message.text.body;
                    aiAnalysisText = displayContent;
                } else if (message.type === 'image') {
                    console.log('Received image from', senderPhone);
                    displayContent = '[صورة]';
                    mediaInfo = { type: 'image', media_id: message.image.id };
                    try {
                        const { buffer } = await downloadMedia(message.image.id);
                        const ocrText = await performOCR(buffer);
                        aiAnalysisText = ocrText;
                    } catch (e) {
                        aiAnalysisText = '';
                    }
                } else if (message.type === 'audio' || message.type === 'voice') {
                    console.log('Received audio from', senderPhone);
                    displayContent = '[رسالة صوتية]';
                    const mediaId = message.audio ? message.audio.id : message.voice.id;
                    const mimeType = (message.audio || message.voice).mime_type;
                    mediaInfo = { type: 'audio', media_id: mediaId };
                    try {
                        const { buffer } = await downloadMedia(mediaId);
                        const transcription = await transcribeAudio(buffer, mimeType);
                        aiAnalysisText = transcription;
                    } catch (e) {
                        aiAnalysisText = '';
                    }
                } else if (message.type === 'document') {
                    displayContent = `[مستند: ${message.document.filename || 'ملف'}]`;
                    aiAnalysisText = displayContent;
                } else {
                    displayContent = `[نوع رسالة غير مدعوم: ${message.type}]`;
                    aiAnalysisText = '';
                }

                console.log(`Display: ${displayContent} | AI Text: ${aiAnalysisText}`);

                // 1. Find or Create Conversation
                let { data: conversation, error } = await supabase
                    .from('conversations')
                    .select('*')
                    .eq('customer_phone', senderPhone)
                    .eq('status', 'open')
                    .maybeSingle();

                if (error) throw error;

                if (!conversation) {
                    const assignedAgentId = await assignAgent();

                    const { data: newConv, error: createError } = await supabase
                        .from('conversations')
                        .insert({
                            user_id: assignedAgentId,
                            customer_name: body.entry[0].changes[0].value.contacts[0]?.profile?.name || 'WhatsApp User',
                            customer_phone: senderPhone,
                            channel: 'whatsapp',
                            status: 'open'
                        })
                        .select()
                        .single();

                    if (createError) throw createError;
                    conversation = newConv;
                }

                // 2. Store message (Only displayContent goes here)
                const { error: insertError } = await supabase
                    .from('conversation_messages')
                    .insert({
                        conversation_id: conversation.id,
                        content: displayContent,
                        sender_type: 'customer',
                        sender_name: conversation.customer_name || 'Customer',
                        media_type: mediaInfo?.type,
                        media_id: mediaInfo?.media_id,
                        sent_at: new Date()
                    });

                if (insertError) {
                    console.error('❌ FAILED to insert message into DB:', JSON.stringify(insertError));
                } else {
                    console.log('✅ Message saved to DB successfully for conversation:', conversation.id);
                }

                // 3. AI Processing (Use aiAnalysisText here)
                processMessageWithAI(conversation.id, aiAnalysisText || displayContent, senderPhone).catch(err => console.error("AI Error:", err));
            }
            res.sendStatus(200);
        } else {
            res.sendStatus(404);
        }
    } catch (err) {
        console.error('Meta Webhook Error:', err);
        res.sendStatus(500);
    }
};

const sendMessage = async (req, res) => {
    const { to, message, conversationId, senderName } = req.body;

    if (!to || !message) {
        return res.status(400).json({ error: 'Missing phone number (to) or message content' });
    }

    try {
        const { sendWhatsAppMessage } = require('../services/whatsappService');
        const result = await sendWhatsAppMessage(to, message, conversationId, senderName);
        res.json({ success: true, result });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getMedia = async (req, res) => {
    const { mediaId } = req.params;
    try {
        const { buffer, mimeType } = await downloadMedia(mediaId);
        res.setHeader('Content-Type', mimeType);
        res.send(buffer);
    } catch (error) {
        console.error('Error fetching media:', error);
        res.status(500).send('Error fetching media');
    }
};

module.exports = {
    verifyWebhook,
    handleIncomingMessage,
    sendMessage,
    getMedia
};
