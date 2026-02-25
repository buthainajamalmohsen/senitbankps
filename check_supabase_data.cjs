const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function checkData() {
    console.log('--- Checking Supabase Data ---');

    const { count: convCount } = await supabase.from('conversations').select('*', { count: 'exact', head: true });
    console.log('Conversations count:', convCount);

    const { count: msgCount } = await supabase.from('conversation_messages').select('*', { count: 'exact', head: true });
    console.log('Messages count:', msgCount);

    const { count: analyticsCount } = await supabase.from('conversation_analytics').select('*', { count: 'exact', head: true });
    console.log('Conversation Analytics count:', analyticsCount);

    const { data: latestConvs } = await supabase.from('conversations').select('id, user_id, customer_name, created_at').limit(5);
    console.log('Latest Conversations:', JSON.stringify(latestConvs, null, 2));

    const { data: profiles } = await supabase.from('profiles').select('user_id, full_name, email');
    console.log('Profiles:', JSON.stringify(profiles, null, 2));
}

checkData();
