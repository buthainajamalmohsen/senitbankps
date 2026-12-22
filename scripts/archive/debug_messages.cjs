const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');

// Searching for .env in current and subdirectories
const envPath = path.join(__dirname, 'server', '.env');
dotenv.config({ path: envPath });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function checkMessages() {
    try {
        const { data: messages, error } = await supabase
            .from('conversation_messages')
            .select('*')
            .order('sent_at', { ascending: false })
            .limit(10);

        if (error) throw error;

        console.log('--- RECENT MESSAGES ---');
        messages.forEach(m => {
            console.log(`[${m.sent_at}] ${m.sender_type}: ${m.content}`);
        });

    } catch (err) {
        console.error('Error:', err.message);
    }
}

checkMessages();
