const axios = require('axios');
const FormData = require('form-data');
const { whatsapp, supabase } = require('../config');

/** يرفع ملف صوت لميتا (مطلوب قبل الإرسال) ويرجّع media_id. */
async function uploadWhatsAppMedia(buffer, mimeType) {
    const url = `https://graph.facebook.com/v19.0/${whatsapp.phoneNumberId}/media`;
    const form = new FormData();
    form.append('messaging_product', 'whatsapp');
    form.append('file', buffer, { filename: 'voice.ogg', contentType: mimeType });

    const response = await axios.post(url, form, {
        headers: { ...form.getHeaders(), Authorization: `Bearer ${whatsapp.accessToken}` }
    });
    return response.data.id;
}

/**
 * إرسال رسالة صوتية (فويس نوت) للعميل: رفع الملف لميتا ثم إرساله، وتخزينه بـSupabase Storage
 * (نفس نمط الميديا الواردة) حتى يظهر مشغّل صوت بلوحة التحكم أيضاً وليس نصاً فقط.
 */
async function sendWhatsAppVoice(to, audioBuffer, mimeType, conversationId, senderName = 'Bank Representative', textContent = '') {
    const mediaId = await uploadWhatsAppMedia(audioBuffer, mimeType);

    const url = `https://graph.facebook.com/v19.0/${whatsapp.phoneNumberId}/messages`;
    await axios.post(url, {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'audio',
        audio: { id: mediaId }
    }, {
        headers: { Authorization: `Bearer ${whatsapp.accessToken}`, 'Content-Type': 'application/json' }
    });

    let mediaUrl = null;
    try {
        const fileName = `bot_voice_${Date.now()}.ogg`;
        const { error: uploadError } = await supabase.storage
            .from('message-media')
            .upload(fileName, audioBuffer, { contentType: mimeType, upsert: true });
        if (!uploadError) {
            mediaUrl = supabase.storage.from('message-media').getPublicUrl(fileName).data.publicUrl;
        }
    } catch (_) { /* فشل رفع نسخة العرض بالداشبورد لا يوقف إرسال الفويس نوت نفسه */ }

    if (conversationId) {
        await supabase.from('conversation_messages').insert({
            conversation_id: conversationId,
            content: textContent,
            sender_type: 'employee',
            sender_name: senderName,
            media_type: 'audio',
            media_url: mediaUrl,
            sent_at: new Date()
        });
    }
}

async function sendWhatsAppMessage(to, message, conversationId = null, senderName = 'Bank Representative', replyingUserId = null) {
    try {
        const url = `https://graph.facebook.com/v18.0/${whatsapp.phoneNumberId}/messages`;

        const data = {
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: to,
            type: "text",
            text: {
                body: message
            }
        };

        const response = await axios.post(url, data, {
            headers: {
                'Authorization': `Bearer ${whatsapp.accessToken}`,
                'Content-Type': 'application/json'
            }
        });

        // Log the outgoing message to the database
        if (response.data) {
            // If conversationId is not provided, try to find the open conversation for this phone
            if (!conversationId) {
                const { data: conv } = await supabase
                    .from('conversations')
                    .select('id')
                    .eq('customer_phone', to)
                    .eq('status', 'open')
                    .maybeSingle();

                if (conv) conversationId = conv.id;
            }

            if (conversationId) {
                await supabase
                    .from('conversation_messages')
                    .insert({
                        conversation_id: conversationId,
                        content: message,
                        sender_type: 'employee',
                        sender_name: senderName,
                        sent_at: new Date()
                    });

                // Auto-reassign to the replying agent
                if (replyingUserId) {
                    await supabase
                        .from('conversations')
                        .update({ user_id: replyingUserId })
                        .eq('id', conversationId);
                }
            }
        }

        return response.data;
    } catch (error) {
        console.error('Error sending Meta WhatsApp message:', error.response ? error.response.data : error.message);
        throw error;
    }
}

module.exports = {
    sendWhatsAppMessage,
    sendWhatsAppVoice
};
