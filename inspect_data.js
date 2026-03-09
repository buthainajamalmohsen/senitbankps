
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const envContent = fs.readFileSync('c:/senitbankps/server/.env', 'utf8');
const getEnv = (key) => envContent.split('\n').find(l => l.startsWith(key + '=')).split('=')[1].trim();

const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'));

async function inspect() {
    const { data: convs } = await supabase.from('conversations').select('sentiment, category').limit(1000);
    const stats = convs.reduce((acc, c) => {
        acc[c.sentiment || 'none'] = (acc[c.sentiment || 'none'] || 0) + 1;
        return acc;
    }, {});
    console.log('Sentiment Stats:', stats);

    const { data: msgs } = await supabase.from('conversation_messages').select('content').eq('sender_type', 'customer').limit(20);
    console.log('Customer Message Samples:', msgs.map(m => m.content));
    process.exit(0);
}

inspect();
