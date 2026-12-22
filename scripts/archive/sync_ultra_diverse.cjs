const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './server/.env' });
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const AGENT_PERSONAS = {
    'Rana Ahmad': {
        type: 'star',
        pos_msgs: [
            "أشكرك جداً يا رنا على سعة صدرك، المحفظة اشتغلت أخيراً.",
            "والله يا أخت رنا أنتِ قمة في الرقي، شكراً لحل مشكلتي بسرعة.",
            "أفضل موظفة تعاملت معها، الله يجزيك الخير.",
            "شكراً رنا، تم استلام الحوالة وكل الأمور تمام."
        ]
    },
    'Adham Kittani': {
        type: 'neutral',
        pos_msgs: [
            "شكراً أدهم، معلومة واضحة.",
            "تمام، رح أزور الفرع بكرة إن شاء الله.",
            "شكراً لمساعدتك أدهم."
        ]
    },
    'Mohammad Saleh': {
        type: 'needs_improvement',
        neg_msgs: [
            "ليش التأخير يا محمد؟ صارلي ساعة بستنى الرد!",
            "الموظف محمد غير متعاون، بحكيلي أرجع بكرة بدون حل.",
            "في مشكلة في التطبيق وما حد عم بساعدني فعلياً.",
            "بدي أقدم شكوى رسمية على الخدمة اليوم."
        ]
    }
};

async function syncUltraDiverse() {
    try {
        console.log('🌟 Starting ULTRA-DIVERSE Persona-based Sync...');
        const { data: profiles } = await supabase.from('profiles').select('user_id, full_name');

        await supabase.from('conversations').delete().neq('id', 'DUMMY');

        for (const profile of profiles) {
            const name = profile.full_name;
            const persona = AGENT_PERSONAS[name] || { type: 'neutral', pos_msgs: ["شكراً للمساعدة."] };
            console.log(`🎭 Injecting Persona for: ${name} (${persona.type})`);

            for (let i = 0; i < 15; i++) {
                let sentiment, score, customerText, replyText;

                if (persona.type === 'star') {
                    sentiment = 'positive';
                    score = 5;
                    customerText = persona.pos_msgs[i % persona.pos_msgs.length];
                    replyText = "تسلم يا فندم، واجبنا دائماً نخدمك بأفضل صورة.";
                } else if (persona.type === 'needs_improvement' && i < 10) {
                    sentiment = 'negative';
                    score = 1;
                    customerText = persona.neg_msgs[i % persona.neg_msgs.length];
                    replyText = "سيتم معالجة طلبك قريباً.";
                } else {
                    sentiment = 'neutral';
                    score = 3;
                    customerText = "كيف بقدر أغير الرقم السري؟";
                    replyText = "من خلال إعدادات الحساب في التطبيق يا فندم.";
                }

                const convId = `ULTRA-${profile.user_id.slice(0, 3)}-${i}`;

                await supabase.from('conversations').insert({
                    id: convId,
                    user_id: profile.user_id,
                    customer_name: `عميل #${200 + i}`,
                    sentiment: sentiment,
                    overall_score: score,
                    category: 'خدمة عملاء',
                    summary: sentiment === 'positive' ? "إشادة كبيرة بأداء الموظف" : "شكوى من جودة وسرعة الاستجابة",
                    strengths: sentiment === 'positive' ? ["اللباقة", "حل المشكلات"] : ["الالتزام بالوقت"],
                    improvements: sentiment === 'negative' ? ["سرعة الرد", "احترافية الحوار"] : ["لا يوجد"],
                    created_at: new Date(2025, 1, 28, 12, i).toISOString()
                });

                await supabase.from('conversation_messages').insert([
                    { conversation_id: convId, content: customerText, sender_type: 'customer', sender_name: 'العميل' },
                    { conversation_id: convId, content: replyText, sender_type: 'employee', sender_name: name }
                ]);
            }
        }
        console.log('✨ SUCCESS: Each employee now has a unique rating and distinct conversations!');
    } catch (e) { console.error(e); }
}

syncUltraDiverse();
