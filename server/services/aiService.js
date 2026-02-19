const { openai, supabase } = require('../config');

async function processMessageWithAI(conversationId, message, customerPhone) {
    try {
        console.log(`Processing message for conversation ${conversationId} with AI...`);

        const response = await openai.chat.completions.create({
            model: "google/gemini-pro",
            messages: [
                { role: "system", content: "Analyze the sentiment of this customer message. Return extremely concise analysis." },
                { role: "user", content: message }
            ],
        });

        const aiAnalysis = response.choices[0]?.message?.content;
        console.log('AI Analysis:', aiAnalysis);

        // Optional: Update conversation with AI insights
        // await supabase.from('conversations').update({ sentiment: aiAnalysis }).eq('id', conversationId);

        return aiAnalysis;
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
