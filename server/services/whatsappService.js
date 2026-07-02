const axios = require('axios');
const { whatsapp, supabase } = require('../config');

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
    sendWhatsAppMessage
};
