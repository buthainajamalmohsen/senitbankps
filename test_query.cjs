const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');

const envPath = path.join(__dirname, 'server', '.env');
dotenv.config({ path: envPath });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function testFetch() {
    console.log("Fetching conversations...");
    const { data, error } = await supabase
        .from('conversations')
        .select('*, conversation_messages(*)')
        .order('created_at', { ascending: false })
        .limit(5);

    if (error) {
        console.error("Query Error:", error.message, error.details, error.hint);
    } else {
        console.log("Query Success! Found", data.length, "conversations.");
        data.forEach(c => console.log(`- ID: ${c.id}, Name: ${c.customer_name}, Status: ${c.status}`));
    }
}

testFetch();
