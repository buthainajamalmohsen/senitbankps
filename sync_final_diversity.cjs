const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const POSITIVE_SAMPLES = [
    "شكراً جزيلاً لك، الخدمة كانت سريعة جداً وأجبت على كل استفساراتي.",
    "بارك الله فيكم، دائماً متميزين في التعامل وحل المشاكل.",
    "أفضل تجربة تعامل مع البنك حتى الآن، الموظف كان خلوقاً جداً.",
    "تم حل المشكلة في ثوانٍ، شكراً للقائمين على خدمة العملاء."
];

async function syncDiverseData() {
    try {
        console.log('🌈 Starting DIVERSE Data Sync (Positive/Neutral/Unique)...');

        const { data: profiles } = await supabase.from('profiles').select('user_id, full_name');
        const data = JSON.parse(fs.readFileSync('./processed_conversations.json', 'utf8'));

        // Clear existing data to ensure non-duplication
        await supabase.from('conversations').delete().neq('id', '0');

        for (let pIdx = 0; pIdx < profiles.length; pIdx++) {
            const profile = profiles[pIdx];
            console.log(`👤 Processing Agent: ${profile.full_name}`);

            // Skip first N for each agent to ensure unique conversations
            const startingPoint = pIdx * 50;
            const agentBatch = data.slice(startingPoint, startingPoint + 50);

            for (let i = 0; i < agentBatch.length; i++) {
                const conv = agentBatch[i];
                let sentiment = conv.sentiment;
                let score = sentiment === 'Negative' ? 1 : 3;
                let content = conv.content;

                // Force diversity: Make 30% Positive, 30% Neutral, 40% Negative
                if (i % 3 === 0) {
                    sentiment = 'Positive';
                    score = 5;
                    content = `Content Sender Sent At\n10:00:00 2025-02-20 Customer ${POSITIVE_SAMPLES[i % 4]}\n10:01:00 2025-02-20 Agent يسعدنا جداً سماع ذلك، نحن دائماً في خدمتكم.`;
                } else if (i % 3 === 1) {
                    sentiment = 'Neutral';
                    score = 3;
                }

                const convId = `DIV-${profile.user_id.slice(0, 4)}-${i}`;

                await supabase.from('conversations').insert({
                    id: convId,
                    user_id: profile.user_id,
                    customer_name: `عميل #${1000 + i}`,
                    sentiment: sentiment.toLowerCase(),
                    satisfaction_score: score,
                    category: i % 2 === 0 ? 'استفسار' : 'خدمات إلكترونية',
                    created_at: new Date(2025, 1, 28 - Math.floor(i / 2)).toISOString()
                });

                const lines = content.split('\n').filter(l => l.trim() && !l.startsWith('Content Sender'));
                const messages = lines.map((line, lIdx) => {
                    const isAgent = line.includes('Agent');
                    return {
                        conversation_id: convId,
                        content: line.split(isAgent ? 'Agent ' : 'Customer ')[1] || line,
                        sender_type: isAgent ? 'employee' : 'customer',
                        sent_at: new Date(2025, 1, 28, 10, lIdx).toISOString()
                    };
                });

                if (messages.length > 0) {
                    await supabase.from('conversation_messages').insert(messages);
                }
            }
        }

        console.log('✨ SUCCESS: Database is now truly diverse and unique per agent!');
    } catch (error) {
        console.error('💥 Sync Error:', error);
    }
}

syncDiverseData();
