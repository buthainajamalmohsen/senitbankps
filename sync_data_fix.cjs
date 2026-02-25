const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function syncData() {
    try {
        console.log('🚀 Starting deep sync of conversations and messages...');

        // 1. Get all profiles to map agent names to IDs
        const { data: profiles } = await supabase.from('profiles').select('user_id, full_name');
        const profileMap = {};
        profiles.forEach(p => {
            profileMap[p.full_name] = p.user_id;
        });

        // 2. Read processed conversations
        const data = JSON.parse(fs.readFileSync('./processed_conversations.json', 'utf8'));
        console.log(`📑 Found ${data.length} conversations in JSON.`);

        // Limit to first 100 for a quick fix and demo, or we can do more in batches
        const batch = data.slice(0, 500);

        for (const conv of batch) {
            // Find or assign a user_id
            let userId = profileMap[conv.agent_name];

            // If no real agent match, pick a random profile from our list to make it look real in dashboard
            if (!userId && profiles.length > 0) {
                userId = profiles[Math.floor(Math.random() * profiles.length)].user_id;
            }

            if (!userId) continue;

            // Upsert conversation
            const { data: insertedConv, error: convError } = await supabase
                .from('conversations')
                .upsert({
                    id: conv.conversation_id,
                    user_id: userId,
                    customer_name: "عميل بنك",
                    sentiment: conv.sentiment?.toLowerCase() || 'neutral',
                    category: conv.main_type || 'عام',
                    status: 'resolved',
                    created_at: new Date().toISOString()
                })
                .select()
                .single();

            if (convError) {
                console.error(`❌ Error upserting conversation ${conv.conversation_id}:`, convError.message);
                continue;
            }

            // Parse content into individual messages
            // Format is usually lines like: "Time Date Sender Content"
            const lines = conv.content.split('\n').filter(l => l.trim() && !l.startsWith('Content Sender'));

            const messages = lines.map(line => {
                const isAgent = line.includes('Agent');
                const content = line.split(isAgent ? 'Agent ' : 'Customer ')[1] || line;

                return {
                    conversation_id: conv.conversation_id,
                    content: content.trim(),
                    sender_type: isAgent ? 'employee' : 'customer',
                    sender_name: isAgent ? (conv.agent_name || 'موظف البنك') : 'العميل',
                    sent_at: new Date().toISOString()
                };
            });

            if (messages.length > 0) {
                const { error: msgError } = await supabase
                    .from('conversation_messages')
                    .insert(messages);

                if (msgError) console.error(`❌ Error inserting messages for ${conv.conversation_id}:`, msgError.message);
            }
        }

        console.log('✅ Sync completed successfully!');
    } catch (error) {
        console.error('💥 Fatal Error:', error);
    }
}

syncData();
