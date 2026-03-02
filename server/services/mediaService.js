const axios = require('axios');
const { whatsapp, openai } = require('../config');
const fs = require('fs');
const path = require('path');

// No Tesseract here to speed up for now, unless requested later.
// We will just mark it metadata for now.

async function downloadMedia(mediaId) {
    try {
        const response = await axios.get(`https://graph.facebook.com/v18.0/${mediaId}`, {
            headers: { Authorization: `Bearer ${whatsapp.accessToken}` }
        });
        const mediaUrl = response.data.url;
        const mimeType = response.data.mime_type;
        const fileResponse = await axios.get(mediaUrl, {
            headers: { Authorization: `Bearer ${whatsapp.accessToken}` },
            responseType: 'arraybuffer'
        });
        return {
            buffer: Buffer.from(fileResponse.data),
            mimeType: mimeType,
            extension: mimeType.split('/')[1] || 'bin'
        };
    } catch (error) {
        console.error('Download Media Error:', error.response?.data || error.message);
        throw error;
    }
}

async function performOCR(imageBuffer) {
    return '[جاري معالجة الصورة نصوصاً...]'; // Faster response, process OCR in true bg later
}

async function transcribeAudio(audioBuffer, mimeType) {
    return '[رسالة صوتية]';
}

module.exports = {
    downloadMedia,
    performOCR,
    transcribeAudio
};
