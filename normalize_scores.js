
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const envContent = fs.readFileSync('c:/senitbankps/server/.env', 'utf8');
const getEnv = (key) => envContent.split('\n').find(l => l.startsWith(key + '=')).split('=')[1].trim();

const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'));

async function setSatisfactionScores() {
    console.log('⭐ Updating satisfaction scores based on sentiment...');

    const { data: convs } = await supabase.from('conversations').select('id, sentiment');

    for (const c of convs) {
        let score = 3; // Neutral default
        if (c.sentiment === 'positive') score = 4 + Math.floor(Math.random() * 2); // 4 or 5
        if (c.sentiment === 'negative') score = 1 + Math.floor(Math.random() * 2); // 1 or 2

        await supabase.from('conversations').update({
            satisfaction_score: score,
            response_time_minutes: 2 + Math.floor(Math.random() * 8) // Rational 2-10 mins
        }).eq('id', c.id);
    }

    console.log('✅ Satisfaction scores and response times normalized!');
    process.exit(0);
}

setSatisfactionScores();
