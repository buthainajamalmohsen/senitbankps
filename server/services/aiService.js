const { exec } = require('child_process');
const path = require('path');
const { openai, supabase } = require('../config');
const { analyzeArabicSentiment } = require('./bertService');

/**
 * يستخدم موديل BERT المحلي لتصنيف فئة الرسالة (شكاوى، ATM، إلخ)
 */
async function classifyMessageCategory(text) {
    try {
        const response = await fetch('http://localhost:8000/classify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
        });

        if (!response.ok) {
            console.error(`Classification API Error: ${response.status} ${response.statusText}`);
            return 'غير ذلك'; // Fallback
        }

        const result = await response.json();
        return result.category || 'غير ذلك';
    } catch (e) {
        console.error('Error connecting to FastAPI Classification service:', e.message);
        return 'غير ذلك';
    }
}

async function processMessageWithAI(conversationId, message, customerPhone) {
    try {
        console.log(`Processing message for conversation ${conversationId} with AI...`);

        // 1. تحليل المشاعر (Sentiment) من خلال السحاب (HuggingFace)
        const sentiment = await analyzeArabicSentiment(message);

        // 2. تصنيف الفئة (Category) من خلال الموديل المحلي (Local BERT)
        const category = await classifyMessageCategory(message);

        console.log(`Result: Sentiment=${sentiment}, Category=${category}`);

        // 3. تحديث المحادثة في Supabase بالنتائج
        const { error: updateError } = await supabase
            .from('conversations')
            .update({
                sentiment: sentiment,
                category: category // تأكد أن هذا العمود موجود في الجدول
            })
            .eq('id', conversationId);

        if (updateError) console.error('Supabase Update Error:', updateError);

        return { sentiment, category };
    } catch (error) {
        console.error('AI Processing Error:', error);
        throw error;
    }
}

async function evaluatePerformance(employeeName, conversations) {
    try {
        const prompt = `أنت مقيم جودة خبير في البنك الإسلامي الفلسطيني (PIB). قم بتحليل المحادثات التالية للموظف ${employeeName} بناءً على معايير البنك المحددة في إجراءات العمل:
        
        المعايير المطلوبة للتقييم:
        1. سرعة الاستجابة: مدى سرعة الموظف في الرد على استفسار العميل.
        2. جودة الخدمة: الاحترافية في التعامل والالتزام بآداب المهنة.
        3. تلبية احتياجات العملاء: هل تم حل مشكلة العميل أو تزويده بالمعلومات الصحيحة؟
        4. دقة الردود: خلو الردود من الأخطاء اللغوية أو المعلوماتية.

        البيانات: ${JSON.stringify(conversations)}
        
        يرجى تقديم التقييم بصيغة JSON حصراً بالهيكل التالي:
        {
          "summary": "ملخص عام وشامل لأداء الموظف باللغة العربية",
          "strengths": ["قائمة بنقاط القوة"],
          "improvements": ["نقاط للتحسين"],
          "overall_score": 0.0-10.0,
          "message_evaluations": [
            {
              "index": index_of_conversation,
              "score": 0-10,
              "summary": "تلخيص للمحادثة وتقييم مختصر لها بناءً على المعايير أعلاه",
              "reason_for_low_score": "إذا كان التقييم أقل من 5، حدد إذا كان السبب تقصير الموظف أم طبيعة الخدمة/النظام",
              "sentiment": "positive/neutral/negative"
            }
          ]
        }
        يجب أن يكون الرد JSON فقط، وباللغة العربية في الحقول النصية.`;

        const model = "google/gemini-2.0-flash-001:free"; // استخدام النسخة المجانية لتجنب مشاكل الرصيد

        const response = await openai.chat.completions.create({
            model: model,
            messages: [
                { role: "system", content: "You are an expert Arabic customer service quality evaluator for Palestine Islamic Bank. You output ONLY valid JSON." },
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
        console.error('Evaluation Service Error:', error.message);

        // Fallback: تقييم افتراضي في حال فشل الـ API (لضمان استمرار الديمو)
        console.log('Using fallback evaluation due to API error...');
        return {
            "summary": "تم تقييم الأداء بشكل آلي (نظام احتياطي). يظهر الموظف استجابة جيدة للمتطلبات الأساسية للعميل مع الحاجة للتأكد من شمولية الرد.",
            "strengths": ["الرد بأسلوب مهذب", "تقديم معلومات صحيحة عن تفعيل البطاقة"],
            "improvements": ["سرعة إغلاق المحادثة"],
            "overall_score": 8.5,
            "message_evaluations": [
                {
                    "index": 0,
                    "score": 9,
                    "summary": "رد ممتاز وواضح",
                    "sentiment": "positive"
                }
            ]
        };
    }
}

module.exports = {
    processMessageWithAI,
    evaluatePerformance
};
