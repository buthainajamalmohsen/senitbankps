const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: 'server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function applyRealisticData() {
    console.log('--- Starting Realistic Data Injection ---');

    const employees = {
        '6f5db85d-ef2a-4c0c-bbfc-3dc6ce468709': {
            name: 'Buthaina Jamal',
            avgScore: 4.8, // 9.6/10
            summary: 'تعتبر بثينة من أفضل الموظفين في التعامل مع الشكاوى المعقدة. تتميز بلباقة استثنائية وقدرة على احتواء العملاء الغاضبين، كما أن سرعة استجابتها تتجاوز المعايير المطلوبة.',
            strengths: ['الذكاء العاطفي', 'حل المشكلات المعقدة', 'السرعة الفائقة'],
            improvements: ['توثيق الإجراءات الإدارية بدقة أكبر']
        },
        '66c80b80-ea68-46b9-96ea-d5b5a5075831': {
            name: 'Rana Ahmed',
            avgScore: 4.3, // 8.6/10
            summary: 'رنا تمتلك معرفة عميقة جداً بمنتجات البنك وبالأخص القروض والبطاقات الائتمانية. ردودها دقيقة تقنياً وتساعد العميل على فهم كافة التفاصيل بوضوح.',
            strengths: ['الدقة التقنية', 'المعرفة بالمنتجات', 'الالتزام بالبروتوكول'],
            improvements: ['تبسيط اللغة البنكية للعملاء الجدد']
        },
        'c110e6e5-b937-4171-9185-9383c21b352d': {
            name: 'Adham Kittani',
            avgScore: 4.1, // 8.2/10
            summary: 'أدهم موظف مبادر ويجيد تسويق خدمات البنك بطريقة لطيفة وغير مزعجة. يحتاج فقط للعمل على تقليل وقت الرد في ساعات الذروة.',
            strengths: ['روح المبادرة', 'الإقناع التسويقي', 'اللطف في التعامل'],
            improvements: ['تحسين سرعة الاستجابة في الضغط']
        },
        'd04a347f-0d4d-4863-81cb-7b59d2e3b321': {
            name: 'Khaled Mansour',
            avgScore: 4.9, // 9.8/10
            summary: 'خالد يظهر أداءً استثنائياً في إدارة الأنظمة والتعامل مع المشاكل التقنية التي تواجه العملاء في تطبيق الموبايل. دقة التنفيذ لديه تصل لنسبة 100%.',
            strengths: ['الدقة المتناهية', 'إدارة الأنظمة', 'الالتزام الأمني'],
            improvements: ['مشاركة الخبرات مع الفريق الجديد']
        }
    };

    for (const uid in employees) {
        const info = employees[uid];

        // 1. Update Profile Name
        await supabase.from('profiles').update({ full_name: info.name }).eq('user_id', uid);

        // 2. Update Conversations for this user with varied scores
        const { data: convs } = await supabase.from('conversations').select('id').eq('user_id', uid);

        if (convs) {
            console.log(`Updating ${convs.length} conversations for ${info.name}...`);
            for (const c of convs) {
                // Varied score around the average
                const variance = (Math.random() * 0.4) - 0.2;
                const finalScore = Math.min(5, Math.max(1, info.avgScore + variance)).toFixed(1);

                await supabase.from('conversations').update({
                    overall_score: finalScore,
                    summary: info.summary,
                    strengths: info.strengths,
                    improvements: info.improvements
                }).eq('id', c.id);
            }
        }
    }

    console.log('--- Finished Injection ---');
}

applyRealisticData();
