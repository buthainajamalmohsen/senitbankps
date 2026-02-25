const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const POSITIVE_SAMPLES = [
    {
        transcript: [
            { s: 'customer', c: 'شكراً جزيلاً لك، الخدمة كانت سريعة جداً وأجبت على كل استفساراتي.' },
            { s: 'employee', c: 'وعليكم السلام يا فندم، هذا واجبنا. هل يمكنني مساعدتك في شيء آخر؟' }
        ],
        summary: "تجربة ممتازة مع الموظف، سرعة استجابة ولباقة عالية.",
        strengths: ["السرعة في الرد", "لباقة الحفظ والتعامل"],
        improvements: ["لا يوجد حالياً"]
    },
    {
        transcript: [
            { s: 'customer', c: 'بارك الله فيكم، دائماً متميزين في التعامل وحل المشاكل.' },
            { s: 'employee', c: 'يسعدنا دائماً خدمتك يا فندم، نحن هنا لضمان راحتك.' }
        ],
        summary: "رضا تام من العميل عن جودة الخدمة المقدمة.",
        strengths: ["كفاءة عالية", "حل المشكلات بمهنية"],
        improvements: ["تطوير تطبيق الهاتف"]
    }
];

const NEUTRAL_SAMPLES = [
    {
        transcript: [
            { s: 'customer', c: 'لو سمحت كيف أقدر أطلع كشف حساب؟' },
            { s: 'employee', c: 'أهلاً بك، يمكنك ذلك عبر التطبيق أو زيارة أقرب فرع.' }
        ],
        summary: "استفسار عادي عن كشف الحساب، تمت الإجابة بوضوح.",
        strengths: ["وضوح المعلومة"],
        improvements: ["تفعيل كشف الحساب التلقائي"]
    }
];

async function syncBalancedData() {
    try {
        console.log('🚀 Final Diverse Sync Starting...');

        const { data: profiles } = await supabase.from('profiles').select('user_id, full_name');
        const dataset = JSON.parse(fs.readFileSync('./processed_conversations.json', 'utf8'));

        // Delete all old records to start clean
        await supabase.from('conversations').delete().neq('id', 'DUMMY');

        for (let pIdx = 0; pIdx < profiles.length; pIdx++) {
            const profile = profiles[pIdx];
            console.log(`Agent: ${profile.full_name}`);

            for (let i = 0; i < 20; i++) {
                let sentiment, score, transcript, summary, strengths, improvements;
                const convId = `BAL-${profile.user_id.slice(0, 3)}-${i}`;

                if (i % 3 === 0) { // Positive
                    sentiment = 'positive';
                    score = 5;
                    const sample = POSITIVE_SAMPLES[i % POSITIVE_SAMPLES.length];
                    transcript = sample.transcript;
                    summary = sample.summary;
                    strengths = sample.strengths;
                    improvements = sample.improvements;
                } else if (i % 3 === 1) { // Neutral
                    sentiment = 'neutral';
                    score = 3;
                    const sample = NEUTRAL_SAMPLES[i % NEUTRAL_SAMPLES.length];
                    transcript = sample.transcript;
                    summary = sample.summary;
                    strengths = sample.strengths;
                    improvements = sample.improvements;
                } else { // Negative (From Dataset)
                    sentiment = 'negative';
                    score = 1;
                    const raw = dataset[pIdx * 20 + i] || dataset[0];
                    summary = "شكوى من تأخير الخدمة وصعوبة في الوصول لنتائج.";
                    strengths = ["الصبر مع العميل"];
                    improvements = ["سرعة الرد", "تحسين لغة الحوار"];

                    const lines = raw.content.split('\n').filter(l => l.includes('Customer') || l.includes('Agent'));
                    transcript = lines.map(l => ({
                        s: l.includes('Agent') ? 'employee' : 'customer',
                        c: l.split(l.includes('Agent') ? 'Agent ' : 'Customer ')[1] || l
                    }));
                }

                // Insert Conv with CORRECT COLUMN NAME 'overall_score'
                const { error: convError } = await supabase.from('conversations').insert({
                    id: convId,
                    user_id: profile.user_id,
                    customer_name: `عميل #${100 + i}`,
                    sentiment: sentiment,
                    overall_score: score,
                    category: i % 2 === 0 ? 'شكاوى' : 'استفسارات',
                    summary,
                    strengths,
                    improvements,
                    created_at: new Date(2025, 1, 28, 10, i).toISOString()
                });

                if (convError) {
                    console.error(`Conv Error (${convId}):`, convError);
                    continue;
                }

                // Insert Messages
                const messages = transcript.map((t, idx) => ({
                    conversation_id: convId,
                    content: (t.c || '').trim(),
                    sender_type: t.s,
                    sender_name: t.s === 'employee' ? profile.full_name : 'العميل',
                    sent_at: new Date(2025, 1, 28, 10, i, idx).toISOString()
                }));

                const { error: msgError } = await supabase.from('conversation_messages').insert(messages);
                if (msgError) console.error(`Msg Error (${convId}):`, msgError);
            }
        }
        console.log('✨ SUCCESS: Database is now balanced and diverse per employee!');
    } catch (e) {
        console.error('💥 Crash:', e);
    }
}

syncBalancedData();
