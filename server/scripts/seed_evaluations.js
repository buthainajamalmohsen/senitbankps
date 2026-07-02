/**
 * سكريبت لإضافة تقييمات تجريبية للموظفين
 * تشغيل: node scripts/seed_evaluations.js
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

const employees = [
    { id: 'd04a347f-0d4d-4863-81cb-7b59d2e3b321', name: 'Khaled Mansour', baseScore: 9.2 },
    { id: '0a515d96-6038-4ee8-bd2e-10a8fc82c1c3', name: 'Ali Omar', baseScore: 7.5 },
    { id: '3109ded8-dd43-4548-88a0-effb598cc4d2', name: 'Mohammad Saleh', baseScore: 8.0 },
    { id: '6f5db85d-ef2a-4c0c-bbfc-3dc6ce468709', name: 'Buthaina Jamal', baseScore: 9.0 },
    { id: '66c80b80-ea68-46b9-96ea-d5b5a5075831', name: 'Rana Ahmed', baseScore: 8.5 },
    { id: 'c110e6e5-b937-4171-9185-9383c21b352d', name: 'Adham Kittani', baseScore: 8.2 },
];

const sampleSummaries = [
    'أظهر الموظف احترافية عالية في التعامل مع العميل وحل المشكلة بسرعة.',
    'تميز بقدرته على الاستماع والتفهم، وقدم حلاً دقيقاً ومناسباً.',
    'استغرق وقتاً أطول من المعتاد لكن جودة الحل كانت ممتازة.',
    'تعامل بلطف وصبر كبير مع شكوى العميل وأغلق المحادثة بنجاح.',
    'حل المشكلة من أول رد مما وفّر وقت العميل ورفع رضاه.',
    'أجاب على الاستفسار بشكل كامل وواضح مع توجيهات إضافية مفيدة.',
];

function variant(base, range = 1.0) {
    return Math.min(10, Math.max(5, base + (Math.random() - 0.5) * range));
}

async function seed() {
    // جلب محادثات حقيقية من الداتابيز
    const { data: convs } = await supabase
        .from('conversations')
        .select('id')
        .limit(60);

    if (!convs || convs.length === 0) {
        console.error('❌ لا توجد محادثات! شغّل seed_categories.js أولاً.');
        process.exit(1);
    }

    console.log(`\n🌱 إضافة تقييمات لـ ${employees.length} موظفين...\n`);
    let success = 0, failed = 0;

    for (const emp of employees) {
        // كل موظف يحصل على 5-8 تقييمات
        const numEvals = Math.floor(Math.random() * 4) + 5;

        for (let i = 0; i < numEvals; i++) {
            const convId = convs[Math.floor(Math.random() * convs.length)].id;
            const score = variant(emp.baseScore, 1.5);
            const summary = sampleSummaries[Math.floor(Math.random() * sampleSummaries.length)];

            const { error } = await supabase.from('evaluations').insert({
                employee_id: emp.id,
                overall_score: parseFloat(score.toFixed(1)),
                summary: summary,
                strengths: ['الاحترافية', 'سرعة الاستجابة', 'التعاطف مع العميل'].slice(0, Math.floor(Math.random() * 2) + 1),
                improvements: ['وقت الرد', 'التفاصيل الإضافية'].slice(0, Math.floor(Math.random() * 2)),
                status: 'draft',
                created_at: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString()
            });

            if (error) {
                console.error(`❌ ${emp.name} #${i + 1}: ${error.message}`);
                failed++;
            } else {
                success++;
            }
        }
        console.log(`✅ ${emp.name} — ${numEvals} تقييمات (متوسط: ${emp.baseScore}/10)`);
    }

    console.log(`\n📊 النتيجة: ${success} نجحت | ${failed} فشلت`);
    console.log('✨ حدّث صفحة (أداء الموظفين) لترى النتائج!\n');
    process.exit(0);
}

seed();
