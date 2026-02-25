const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const POSITIVE_TRANSCRIPTS = [
    [
        { s: 'customer', c: 'السلام عليكم، كنت حابب أشكر الموظف على التعامل الراقي جداً.' },
        { s: 'employee', c: 'وعليكم السلام يا فندم، هذا واجبنا. هل يمكنني مساعدتك في شيء آخر؟' },
        { s: 'customer', c: 'لا شكراً، بس حبيت أوصل شكري للإدارة.' }
    ],
    [
        { s: 'customer', c: 'خدمة سريعة جداً، تم حل مشكلة بطاقتي في أقل من دقيقة.' },
        { s: 'employee', c: 'يسعدنا دائماً خدمتك يا فندم، نحن هنا لضمان راحتك.' },
        { s: 'customer', c: 'شكراً جزيلاً لكم.' }
    ]
];

const NEUTRAL_TRANSCRIPTS = [
    [
        { s: 'customer', c: 'لو سمحت كيف أقدر أطلع كشف حساب؟' },
        { s: 'employee', c: 'أهلاً بك، يمكنك ذلك عبر التطبيق أو زيارة أقرب فرع.' },
        { s: 'customer', c: 'تمام شكراً.' }
    ]
];

async function syncTrulyDiverseData() {
    try {
        console.log('🚀 Final Diverse Sync Starting...');

        const { data: profiles } = await supabase.from('profiles').select('user_id, full_name');
        const dataset = JSON.parse(fs.readFileSync('./processed_conversations.json', 'utf8'));

        // Delete all old records to start clean
        await supabase.from('conversations').delete().neq('id', '000');

        for (let pIdx = 0; pIdx < profiles.length; pIdx++) {
            const profile = profiles[pIdx];
            console.log(`Agent: ${profile.full_name}`);

            for (let i = 0; i < 20; i++) {
                let sentiment, score, transcript;
                const convId = `FIN-${profile.user_id.slice(0, 3)}-${i}`;

                if (i % 3 === 0) { // Positive
                    sentiment = 'positive';
                    score = 5;
                    transcript = POSITIVE_TRANSCRIPTS[i % POSITIVE_TRANSCRIPTS.length];
                } else if (i % 3 === 1) { // Neutral
                    sentiment = 'neutral';
                    score = 3;
                    transcript = NEUTRAL_TRANSCRIPTS[i % NEUTRAL_TRANSCRIPTS.length];
                } else { // Negative (From Dataset)
                    sentiment = 'negative';
                    score = 1;
                    const raw = dataset[pIdx * 20 + i] || dataset[0];
                    const lines = raw.content.split('\n').filter(l => l.includes('Customer') || l.includes('Agent'));
                    transcript = lines.map(l => ({
                        s: l.includes('Agent') ? 'employee' : 'customer',
                        c: l.split(l.includes('Agent') ? 'Agent ' : 'Customer ')[1] || l
                    }));
                }

                // Insert Conv
                await supabase.from('conversations').insert({
                    id: convId,
                    user_id: profile.user_id,
                    customer_name: `عميل محلي #${100 + i}`,
                    sentiment: sentiment,
                    satisfaction_score: score,
                    category: 'خدمة عملاء',
                    created_at: new Date(2025, 1, 28, 10, i).toISOString()
                });

                // Insert Messages
                const messages = transcript.map((t, idx) => ({
                    conversation_id: convId,
                    content: t.c.trim(),
                    sender_type: t.s,
                    sent_at: new Date(2025, 1, 28, 10, i, idx).toISOString()
                }));

                await supabase.from('conversation_messages').insert(messages);
            }
        }
        console.log('✨ SUCCESS: Database is now balanced and diverse per employee!');
    } catch (e) {
        console.error(e);
    }
}

syncTrulyDiverseData();
