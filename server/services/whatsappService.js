const axios = require('axios');
const { whatsapp, supabase } = require('../config');

async function sendWhatsAppMessage(to, message) {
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

        return response.data;
    } catch (error) {
        console.error('Error sending Meta WhatsApp message:', error.response ? error.response.data : error.message);
        throw error;
    }
}

module.exports = {
    sendWhatsAppMessage
};
