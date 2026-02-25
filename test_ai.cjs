const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'server/.env') });
const { supabase } = require('./server/config');
const { processMessageWithAI, evaluatePerformance } = require('./server/services/aiService');

async function runDemo() {
    console.log("🚀 Starting System Demo (CommonJS Version)...");

    const customerPhone = "970599000000";
    const employeeId = "418791c0-6c55-4dc9-bed0-6836d99f07ef"; // خالد منصور (Admin)
    const messageContent = "السلام عليكم، حابب استفسر عن طريقة تفعيل بطاقة الصراف الآلي الجديدة تبعتي، وكيف بقدر أغير الرقم السري؟";

    try {
        console.log("1. Finding or creating demo conversation...");

        // 1. إنشاء محادثة تجريبية
        const { data: conversation, error: convError } = await supabase
            .from('conversations')
            .insert({
                customer_phone: customerPhone,
                user_id: employeeId,
                status: 'open',
                metadata: { source: 'demo' }
            })
            .select()
            .single();

        if (convError) throw convError;
        console.log("✅ Created Demo Conversation:", conversation.id);

        // 2. تحليل الرسالة بالذكاء الاصطناعي (تصنيف + مشاعر)
        console.log("🧠 Analyzing message with AI (BERT)...");
        const aiResult = await processMessageWithAI(conversation.id, messageContent, customerPhone);
        console.log("📊 AI Result:", aiResult);

        // 3. محاكاة رد الموظف
        const employeeReply = "أهلاً بك يا فندم. تفعيل البطاقة بسيط جداً، يمكنك التوجه لأقرب صراف آلي تابع للبنك الإسلامي الفلسطيني وإدخال البطاقة، ثم اتباع الخطوات التي تظهر على الشاشة لتغيير الرقم السري وتفعيلها فوراً.";

        // 4. تقييم الأداء بالذكاء الاصطناعي (Gemini) بناءً على معايير البنك
        console.log("🤖 Evaluating performance with Gemini...");
        const demoConversations = [
            {
                id: conversation.id,
                messages: [
                    { role: 'customer', content: messageContent },
                    { role: 'employee', content: employeeReply }
                ]
            }
        ];

        const evaluation = await evaluatePerformance("خالد منصور", demoConversations);
        console.log("🏆 Performance Evaluation Results Received.");

        // 5. تحديث التقييم في قاعدة البيانات وإغلاق المحادثة
        const { error: updateError } = await supabase
            .from('conversations')
            .update({
                status: 'closed',
                overall_score: evaluation.overall_score,
                summary: evaluation.summary,
                strengths: evaluation.strengths,
                improvements: evaluation.improvements
            })
            .eq('id', conversation.id);

        if (updateError) console.error("Update Error:", updateError);

        console.log("\n✨ Demo Finished Successfully!");
        console.log("=====================================");
        console.log(`التقييم العام: ${evaluation.overall_score}/10`);
        console.log(`الملخص: ${evaluation.summary}`);
        console.log("=====================================");
        console.log("Check the dashboard now!");

    } catch (error) {
        console.error("❌ Demo Error:", error);
    }
}

runDemo();
