const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function syncExactData() {
    try {
        console.log('🚀 Starting Exact Data Matching and Sync...');

        // 1. Get real registered profiles
        const { data: profiles } = await supabase.from('profiles').select('user_id, full_name');
        const profileMap = {};
        profiles.forEach(p => {
            profileMap[p.full_name] = p.user_id;
        });

        console.log(`👥 Profiles loaded: ${Object.keys(profileMap).join(', ')}`);

        // 2. Read processed conversations
        const data = JSON.parse(fs.readFileSync('./processed_conversations.json', 'utf8'));
        console.log(`📑 Processing ${data.length} conversations...`);

        // Process a large batch (e.g., 1000) to populate the dashboard well
        const batchToProcess = data.slice(0, 1000);

        let processedCount = 0;
        for (const conv of batchToProcess) {
            const userId = profileMap[conv.agent_name];
            if (!userId) continue; // Skip conversations with agents not in our DB

            // 3. Upsert Conversation
            const { error: convError } = await supabase
                .from('conversations')
                .upsert({
                    id: conv.conversation_id,
                    user_id: userId,
                    customer_name: "عميل - " + conv.conversation_id,
                    customer_phone: `97059${Math.floor(1000000 + Math.random() * 9000000)}`,
                    sentiment: conv.sentiment?.toLowerCase() || 'neutral',
                    category: conv.main_type || 'خدمات عامة',
                    status: 'resolved',
                    created_at: new Date().toISOString()
                });

            if (convError) continue;

            // 4. Parse Messages
            const lines = conv.content.split('\n').filter(l => l.trim() && !l.startsWith('Content Sender'));
            const messages = lines.map(line => {
                const isAgent = line.includes('Agent');
                const content = line.split(isAgent ? 'Agent ' : 'Customer ')[1] || line;

                return {
                    conversation_id: conv.conversation_id,
                    content: content.trim(),
                    sender_type: isAgent ? 'employee' : 'customer',
                    sender_name: isAgent ? conv.agent_name : 'العميل',
                    sent_at: new Date().toISOString()
                };
            });

            if (messages.length > 0) {
                await supabase.from('conversation_messages').insert(messages);
            }

            processedCount++;
            if (processedCount % 100 === 0) console.log(`✅ Synced ${processedCount} conversations...`);
        }

        console.log(`✨ DONE! Successfully synced ${processedCount} conversations for the dataset employees.`);
    } catch (error) {
        console.error('💥 Sync Error:', error);
    }
}

syncExactData();
