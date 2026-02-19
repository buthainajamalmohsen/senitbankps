const { openai, supabase } = require('../config');
const { analyzeArabicSentiment } = require('./bertService');

async function processMessageWithAI(conversationId, message, customerPhone) {
    try {
        console.log(`Processing message for conversation ${conversationId} with AI...`);

        // 1. Get high-quality Arabic Sentiment from CamelBERT
        const sentiment = await analyzeArabicSentiment(message);
        console.log(`CamelBERT Sentiment: ${sentiment}`);

        // 2. Update conversation in Supabase with the BERT sentiment
        const { error: updateError } = await supabase
            .from('conversations')
            .update({ sentiment: sentiment })
            .eq('id', conversationId);

        if (updateError) {
            console.error('Supabase Update Error:', updateError);
        }

        return sentiment;
    } catch (error) {
        console.error('AI Processing Error:', error);
        throw error;
    }
}

async function evaluatePerformance(employeeName, conversations) {
    try {
        const prompt = `Evaluate performance for ${employeeName} based on:\n${JSON.stringify(conversations)}`;

        const response = await openai.chat.completions.create({
            model: "google/gemini-2.0-flash-001",
            messages: [
                { role: "system", content: "You are an expert QA evaluator. Provide JSON output." },
                { role: "user", content: prompt }
            ]
        });

        return response.choices[0]?.message?.content;
    } catch (error) {
        console.error('Evaluation Service Error:', error);
        throw error;
    }
}

module.exports = {
    processMessageWithAI,
    evaluatePerformance
};
