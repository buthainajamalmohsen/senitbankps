const axios = require('axios');
const { whatsapp } = require('../config');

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

/**
 * Process media using Gemini for Transcription or OCR
 */
async function processMediaWithGemini(buffer, mimeType, type = 'audio') {
    try {
        if (!process.env.OPENROUTER_API_KEY) {
            console.warn('⚠️ Missing OPENROUTER_API_KEY for Gemini processing');
            return '';
        }

        console.log(`[Gemini] 🧠 Processing ${type} content...`);
        const base64Data = buffer.toString('base64');

        const prompt = type === 'audio'
            ? "استمع لرسالة الصوت باللهجة الفلسطينية واكتب النص الحرفي بدقة. إذا لم يوجد كلام قل [صمت]."
            : "استخرج كل النص المكتوب في هذه الصورة بدقة.";

        const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
            model: "google/gemini-2.0-flash-exp:free",
            messages: [
                {
                    role: "user",
                    content: [
                        { type: "text", text: prompt },
                        {
                            type: "image_url",
                            image_url: { url: `data:${mimeType};base64,${base64Data}` }
                        }
                    ]
                }
            ]
        }, {
            headers: {
                'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json'
            },
            timeout: 45000 // Gemini can be slow for large audio
        });

        const result = response.data.choices[0]?.message?.content || "";
        console.log(`✅ [Gemini Success] Result length: ${result.length}`);
        return result;
    } catch (e) {
        console.error(`❌ Gemini Error:`, e.response?.data || e.message);
        return '';
    }
}

module.exports = { downloadMedia, processMediaWithGemini };
