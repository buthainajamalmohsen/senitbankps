
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

// Read directly from .env string to be safe
const envContent = fs.readFileSync('c:/senitbankps/server/.env', 'utf8');
const getEnv = (key) => envContent.split('\n').find(l => l.startsWith(key + '=')).split('=')[1];

const supabaseUrl = getEnv('SUPABASE_URL');
const supabaseKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkData() {
    console.log('Fetching counts...');
    const { count: positiveCount } = await supabase.from('conversations').select('*', { count: 'exact', head: true }).eq('sentiment', 'positive');
    const { count: negativeCount } = await supabase.from('conversations').select('*', { count: 'exact', head: true }).eq('sentiment', 'negative');
    const { count: neutralCount } = await supabase.from('conversations').select('*', { count: 'exact', head: true }).eq('sentiment', 'neutral');

    console.log(`Counts -> Positive: ${positiveCount}, Negative: ${negativeCount}, Neutral: ${neutralCount}`);

    const { data: recent } = await supabase.from('conversations').select('customer_name, sentiment, category, created_at').order('created_at', { ascending: false }).limit(5);
    console.log('Recent 5:', JSON.stringify(recent, null, 2));
    process.exit(0);
}

checkData();
