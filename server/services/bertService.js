const axios = require('axios');
const { huggingface } = require('../config');

async function analyzeArabicSentiment(text) {
    try {
        const lowerText = text.toLowerCase();
        // Regex override for common positive Palestinian/Arabic phrases (including root variations)
        const positiveKeywords = /يعطيك|عافي|شكرا|كفو|ممتاز|بارك|جزاك|حبيبي|يسلمو|عالشغل|تمام|كويس/;

        if (positiveKeywords.test(lowerText)) {
            console.log(`[Sentiment] Rule match: Positive for "${text}"`);
            return 'positive';
        }

        if (!huggingface.apiKey) {
            console.warn('Hugging Face API Key is missing. Skipping sentiment analysis.');
            return 'neutral';
        }

        const modelId = "CAMeL-Lab/bert-base-arabic-camelbert-da-sentiment";
        // Updated URL based on Hugging Face's new routing system
        const url = `https://router.huggingface.co/hf-inference/models/${modelId}`;

        const response = await axios.post(
            url,
            { inputs: text },
            {
                headers: {
                    Authorization: `Bearer ${huggingface.apiKey}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        // The model typically returns an array of arrays with {label, score}
        // For CAMeL-BERT sentiment: label: "positive", "neutral", or "negative"
        if (response.data && Array.isArray(response.data) && response.data[0]) {
            const results = response.data[0];
            // Find the label with the highest score
            const topResult = results.reduce((prev, current) =>
                (prev.score > current.score) ? prev : current
            );
            return topResult.label;
        }

        return 'neutral';
    } catch (error) {
        console.error('BERT Sentiment Analysis Error:', error.response ? error.response.data : error.message);
        return 'neutral';
    }
}

module.exports = {
    analyzeArabicSentiment
};
