const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

async function syncDatasetRandomly() {
    try {
        console.log('🎲 Starting Random Dataset Sync (No fake messages)...');

        const { data: profiles } = await supabase.from('profiles').select('user_id, full_name');
        const rawData = JSON.parse(fs.readFileSync('./processed_conversations.json', 'utf8'));

        // خلط البيانات الأصلية بشكل عشوائي تماماً
        const shuffledData = shuffleArray([...rawData]);

        // تنظيف المحادثات القديمة
        await supabase.from('conversations').delete().neq('id', 'DUMMY_ID');

        let dataPointer = 0;

        for (const profile of profiles) {
            console.log(`👤 Assigning random dataset conversations to: ${profile.full_name}`);

            // تخصيص 20 محادثة عشوائية من الداتا سيت لكل موظف
            const agentConversations = shuffledData.slice(dataPointer, dataPointer + 20);
            dataPointer += 20;

            for (let i = 0; i < agentConversations.length; i++) {
                const conv = agentConversations[i];
                const convId = `RND-${profile.user_id.slice(0, 4)}-${i}`;

                const sentiment = conv.sentiment?.toLowerCase() || 'neutral';
                const score = sentiment === 'positive' ? 5 : (sentiment === 'negative' ? 1 : 3);

                await supabase.from('conversations').insert({
                    id: convId,
                    user_id: profile.user_id,
                    customer_name: `عميل #${conv.conversation_id.slice(-4)}`,
                    sentiment: sentiment,
                    overall_score: score,
                    category: conv.main_type || 'خدمة عملاء',
                    summary: `محادثة من الداتا سيت حول ${conv.main_type || 'الخدمة'}`,
                    created_at: new Date(2025, 1, 28, 12, i).toISOString()
                });

                // تقسيم المحتوى الأصلي للرسائل (بدون أي تعديل في النص)
                const lines = conv.content.split('\n').filter(l => l.trim() && !l.startsWith('Content Sender'));
                const messages = lines.map((line, lIdx) => {
                    const isAgent = line.includes('Agent');
                    return {
                        conversation_id: convId,
                        content: line.split(isAgent ? 'Agent ' : 'Customer ')[1] || line,
                        sender_type: isAgent ? 'employee' : 'customer',
                        sender_name: isAgent ? profile.full_name : 'العميل',
                        sent_at: new Date(2025, 1, 28, 12, i, lIdx).toISOString()
                    };
                });

                if (messages.length > 0) {
                    await supabase.from('conversation_messages').insert(messages);
                }
            }
        }
        console.log('✨ SUCCESS: Database now has RANDOM conversations from the ORIGINAL dataset!');
    } catch (e) {
        console.error('💥 Sync Error:', e);
    }
}

syncDatasetRandomly();
