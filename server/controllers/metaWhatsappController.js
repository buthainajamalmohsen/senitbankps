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
                let messageText = '';
                let mediaInfo = null;

                // Handle Different Message Types
                if (message.type === 'text') {
                    messageText = message.text.body;
                } else if (message.type === 'image') {
                    console.log('Received image from', senderPhone);
                    try {
                        const { buffer } = await downloadMedia(message.image.id);
                        const ocrText = await performOCR(buffer);
                        messageText = `[صورة] استخراج النص: ${ocrText}`;
                        mediaInfo = { type: 'image', media_id: message.image.id };
                    } catch (e) {
                        messageText = '[صورة] فشل استخراج النص';
                    }
                } else if (message.type === 'audio' || message.type === 'voice') {
                    console.log('Received audio from', senderPhone);
                    try {
                        const { buffer } = await downloadMedia(message.audio ? message.audio.id : message.voice.id);
                        const transcription = await transcribeAudio(buffer, (message.audio || message.voice).mime_type);
                        messageText = `[صوت] تفريغ: ${transcription}`;
                        mediaInfo = { type: 'audio', media_id: (message.audio || message.voice).id };
                    } catch (e) {
                        messageText = '[رسالة صوتية]';
                    }
                } else if (message.type === 'document') {
                    messageText = `[مستند: ${message.document.filename || 'ملف'}]`;
                } else {
                    messageText = `[نوع رسالة غير مدعوم: ${message.type}]`;
                }

                console.log(`Final message content: ${messageText}`);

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

                // 2. Store message
                const { error: insertError } = await supabase
                    .from('conversation_messages')
                    .insert({
                        conversation_id: conversation.id,
                        content: messageText,
                        sender_type: 'customer',
                        sender_name: conversation.customer_name || 'Customer',
                        sent_at: new Date()
                    });

                if (insertError) {
                    console.error('❌ FAILED to insert message into DB:', JSON.stringify(insertError));
                } else {
                    console.log('✅ Message saved to DB successfully for conversation:', conversation.id);
                }

                // 3. AI Processing
                processMessageWithAI(conversation.id, messageText, senderPhone).catch(err => console.error("AI Error:", err));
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

module.exports = {
    verifyWebhook,
    handleIncomingMessage,
    sendMessage
};
