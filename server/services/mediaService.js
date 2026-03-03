const axios = require('axios');
const { whatsapp, openai } = require('../config');
const fs = require('fs');
const path = require('path');

// No Tesseract here to speed up for now, unless requested later.
// We will just mark it metadata for now.

async function downloadMedia(mediaId) {
    try {
        const response = await axios.get(`https://graph.facebook.com/v19.0/${mediaId}`, {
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
    try {
        console.log('Sending image to Gemini for OCR...');
        const base64Image = imageBuffer.toString('base64');

        const response = await openai.chat.completions.create({
            model: "nvidia/nemotron-nano-12b-v2-vl:free",
            messages: [
                {
                    role: "user",
                    content: [
                        { type: "text", text: "استخرج النص العربي الموجود في هذه الصورة بدقة. إذا كانت الصورة تحتوي على مستند بنكي أو بطاقة، استخرج المعلومات الهامة منها. أجب بالنص المستخرج فقط." },
                        {
                            type: "image_url",
                            image_url: {
                                url: `data:image/jpeg;base64,${base64Image}`
                            },
                        },
                    ],
                },
            ],
        });

        const ocrText = response.choices[0]?.message?.content?.trim();
        console.log('OCR Result:', ocrText);
        return ocrText || 'لم يتم العثور على نص في الصورة';
    } catch (error) {
        console.error('OCR Error:', error.message);
        return '[فشل استخراج النص من الصورة]';
    }
}

async function transcribeAudio(audioBuffer, mimeType) {
    try {
        console.log('Transcribing audio with Hugging Face Whisper...');
        const { huggingface } = require('../config');

        if (!huggingface.apiKey) {
            console.warn('Hugging Face API Key is missing, falling back to placeholder.');
            return '[رسالة صوتية] (لم يتم تكوين مفتاح Hugging Face)';
        }

        const response = await axios.post(
            'https://api-inference.huggingface.co/models/openai/whisper-large-v3-turbo',
            audioBuffer,
            {
                headers: {
                    Authorization: `Bearer ${huggingface.apiKey}`,
                    'Content-Type': mimeType
                }
            }
        );

        const transcription = response.data.text || '';
        console.log('Transcription Result:', transcription);
        return transcription || '[رسالة صوتية بدون نص]';
    } catch (error) {
        console.error('Transcription Error:', error.response?.data || error.message);
        return '[رسالة صوتية] (فشل التفريغ النصي)';
    }
}

module.exports = {
    downloadMedia,
    performOCR,
    transcribeAudio
};
