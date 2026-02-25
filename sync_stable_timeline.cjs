const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function syncStableData() {
    try {
        console.log('🚀 Starting Stable Timeline Sync...');

        // 1. Get real profiles
        const { data: profiles } = await supabase.from('profiles').select('user_id, full_name');
        const profileMap = {};
        profiles.forEach(p => profileMap[p.full_name] = p.user_id);

        const data = JSON.parse(fs.readFileSync('./processed_conversations.json', 'utf8'));

        // Let's take the first 600 conversations and distribute them
        const batch = data.slice(0, 600);

        for (let i = 0; i < batch.length; i++) {
            const conv = batch[i];
            const userId = profileMap[conv.agent_name];
            if (!userId) continue;

            // Create a stable past date (spaced 30 minutes apart)
            const date = new Date();
            date.setDate(date.getDate() - Math.floor(i / 48)); // Go back 1 day every 48 convs
            date.setHours(date.getHours() - (i % 24));
            date.setMinutes(i % 60);

            const timestamp = date.toISOString();

            // Upsert Conversation with unique timestamp
            await supabase.from('conversations').upsert({
                id: conv.conversation_id,
                user_id: userId,
                customer_name: `عميل #${conv.conversation_id.slice(-4)}`,
                customer_phone: `97059${1000000 + i}`,
                sentiment: conv.sentiment?.toLowerCase() || 'neutral',
                category: conv.main_type || 'خدمة العملاء',
                status: 'resolved',
                created_at: timestamp
            });

            // Parse and Insert Messages
            const lines = conv.content.split('\n').filter(l => l.trim() && !l.startsWith('Content Sender'));

            // Delete old messages for this conv to avoid duplication
            await supabase.from('conversation_messages').delete().eq('conversation_id', conv.conversation_id);

            const messages = lines.map((line, lineIdx) => {
                const isAgent = line.includes('Agent');
                const content = line.split(isAgent ? 'Agent ' : 'Customer ')[1] || line;

                const msgDate = new Date(date);
                msgDate.setMinutes(msgDate.getMinutes() + lineIdx); // Space messages by 1 min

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

            if (i % 100 === 0) console.log(`✅ Stabilized ${i} conversations...`);
        }

        console.log('✨ Stable sync done! All conversations now have unique timeframes.');
    } catch (error) {
        console.error('💥 Error:', error);
    }
}

syncStableData();
