const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

function getScoreFromSentiment(sentiment) {
    const s = sentiment?.toLowerCase();
    if (s === 'positive') return 5;
    if (s === 'negative') return 1;
    if (s === 'neutral') return 3;
    return 3;
}

async function syncRealData() {
    try {
        console.log('🏁 Starting REAL Data Sync from Dataset...');

        // 1. Get profiles
        const { data: profiles } = await supabase.from('profiles').select('user_id, full_name');
        const profileMap = {};
        profiles.forEach(p => profileMap[p.full_name] = p.user_id);

        const data = JSON.parse(fs.readFileSync('./processed_conversations.json', 'utf8'));
        const batch = data.slice(0, 500);

        for (let i = 0; i < batch.length; i++) {
            const conv = batch[i];
            const userId = profileMap[conv.agent_name];
            if (!userId) continue;

            const score = getScoreFromSentiment(conv.sentiment);

            // Upsert Conversation
            await supabase.from('conversations').upsert({
                id: conv.conversation_id,
                user_id: userId,
                customer_name: `عميل محادثة ${conv.conversation_id}`,
                customer_phone: `97059${i.toString().padStart(7, '0')}`,
                sentiment: conv.sentiment?.toLowerCase() || 'neutral',
                satisfaction_score: score,
                category: conv.main_type || 'خدمة العملاء',
                status: 'resolved',
                created_at: new Date(2025, 1, Math.floor(i / 20) + 1).toISOString() // Distributed in Feb 2025
            });

            // Delete old messages
            await supabase.from('conversation_messages').delete().eq('conversation_id', conv.conversation_id);

            // Parse Messages precisely
            const lines = conv.content.split('\n').filter(l => l.trim() && !l.startsWith('Content Sender'));

            const messages = lines.map((line, lineIdx) => {
                const isAgent = line.includes('Agent');
                const parts = line.split(isAgent ? 'Agent ' : 'Customer ');
                const content = parts[1] || line;

                // Try to extract date from the beginning of the line if it exists
                // Example: "6:26:00 2022-03-23 Customer ..."
                let msgDate = new Date();
                const dateMatch = line.match(/(\d{4}-\d{2}-\d{2})/);
                if (dateMatch) msgDate = new Date(dateMatch[0]);

                return {
                    conversation_id: conv.conversation_id,
                    content: content.trim(),
                    sender_type: isAgent ? 'employee' : 'customer',
                    sender_name: isAgent ? conv.agent_name : 'العميل',
                    sent_at: msgDate.toISOString()
                };
            });

            if (messages.length > 0) {
                await supabase.from('conversation_messages').insert(messages);
            }

            if (i % 50 === 0) console.log(`✅ Processed ${i} real conversations...`);
        }

        console.log('✨ SUCCESS: Database is now synced with REAL data and logical scores!');
    } catch (error) {
        console.error('💥 Sync Error:', error);
    }
}

syncRealData();
