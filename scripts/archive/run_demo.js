
import { supabase } from './server/config.js';
import { processMessageWithAI, evaluatePerformance } from './server/services/aiService.js';

async function runDemo() {
    console.log("🚀 Starting System Demo...");

    const customerPhone = "970599000000";
    const employeeId = "418791c0-6c55-4dc9-bed0-6836d99f07ef"; // خالد منصور
    const messageContent = "السلام عليكم، حابب استفسر عن طريقة تفعيل بطاقة الصراف الآلي الجديدة تبعتي، وكيف بقدر أغير الرقم السري؟";

    try {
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

        // 2. إضافة رسالة من العميل
        const { error: msgError } = await supabase
            .from('conversation_messages')
            .insert({
                conversation_id: conversation.id,
                content: messageContent,
                sender_type: 'customer',
                sender_name: 'عميل تجريبي'
            });

        if (msgError) {
            console.error("Note: conversation_messages table might be missing, skipping message insert.");
        } else {
            console.log("✅ Added Customer Message");
        }

        // 3. تحليل الرسالة بالذكاء الاصطناعي (تصنيف + مشاعر)
        console.log("🧠 Analyzing message with AI (BERT)...");
        const aiResult = await processMessageWithAI(conversation.id, messageContent, customerPhone);
        console.log("📊 AI Result:", aiResult);

        // 4. محاكاة رد الموظف
        const employeeReply = "أهلاً بك يا فندم. تفعيل البطاقة بسيط جداً، يمكنك التوجه لأقرب صراف آلي تابع للبنك الإسلامي الفلسطيني وإدخال البطاقة، ثم اتباع الخطوات التي تظهر على الشاشة لتغيير الرقم السري وتفعيلها فوراً.";
        await supabase
            .from('conversations')
            .update({ status: 'closed' })
            .eq('id', conversation.id);

        // 5. تقييم الأداء بالذكاء الاصطناعي (Gemini) بناءً على معايير البنك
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
        console.log("🏆 Performance Evaluation:", JSON.stringify(evaluation, null, 2));

        // 6. تحديث التقييم في قاعدة البيانات
        await supabase
            .from('conversations')
            .update({
                overall_score: evaluation.overall_score,
                summary: evaluation.summary,
                strengths: evaluation.strengths,
                improvements: evaluation.improvements
            })
            .eq('id', conversation.id);

        console.log("\n✨ Demo Finished Successfully! Check the dashboard now.");

    } catch (error) {
        console.error("❌ Demo Error:", error.message);
    }
}

runDemo();
