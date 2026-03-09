
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: 'c:/senitbankps/server/.env' });

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://ulxhapssyvwreqcklmhj.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkData() {
    const { data: counts, error } = await supabase
        .from('conversations')
        .select('sentiment, count()', { count: 'exact' });

    console.log('Sentiment Distribution:');

    const { data: samples } = await supabase
        .from('conversations')
        .select('customer_name, sentiment, category')
        .limit(20);

    console.log('Samples:', samples);

    const { count: positiveCount } = await supabase.from('conversations').select('*', { count: 'exact', head: true }).eq('sentiment', 'positive');
    const { count: negativeCount } = await supabase.from('conversations').select('*', { count: 'exact', head: true }).eq('sentiment', 'negative');
    const { count: neutralCount } = await supabase.from('conversations').select('*', { count: 'exact', head: true }).eq('sentiment', 'neutral');

    console.log(`Counts -> Positive: ${positiveCount}, Negative: ${negativeCount}, Neutral: ${neutralCount}`);
}

checkData();
