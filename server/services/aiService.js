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
        const prompt = `Analyze the following customer service conversations for employee ${employeeName}.
        Conversations: ${JSON.stringify(conversations)}
        
        Provide a detailed performance evaluation in JSON format with the following structure:
        {
          "summary": "Short overall summary",
          "strengths": ["List", "of", "strengths"],
          "improvements": ["Points", "for", "improvement"],
          "overall_score": 0.0-10.0,
          "message_evaluations": [
            {
              "index": original_conversation_index,
              "score": 0-10,
              "summary": "Brief analysis of this specific interaction",
              "sentiment": "positive/neutral/negative"
            }
          ]
        }
        Return ONLY valid JSON. Arabic is preferred for summary, strengths, and improvements.`;

        const response = await openai.chat.completions.create({
            model: "google/gemini-2.0-flash-001",
            messages: [
                { role: "system", content: "You are an expert Arabic customer service quality evaluator. You output ONLY valid JSON." },
                { role: "user", content: prompt }
            ],
            response_format: { type: "json_object" }
        });

        const content = response.choices[0]?.message?.content;
        try {
            return JSON.parse(content);
        } catch (e) {
            console.error("Failed to parse AI JSON:", content);
            // Fallback: search for JSON in string
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (jsonMatch) return JSON.parse(jsonMatch[0]);
            throw new Error("AI returned invalid JSON format");
        }
    } catch (error) {
        console.error('Evaluation Service Error:', error);
        throw error;
    }
}

module.exports = {
    processMessageWithAI,
    evaluatePerformance
};
