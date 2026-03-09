
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

// Read from .env
const envContent = fs.readFileSync('c:/senitbankps/server/.env', 'utf8');
const getEnv = (key) => envContent.split('\n').find(l => l.startsWith(key + '=')).split('=')[1].trim();

const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'));

const POSITIVE_WORDS = ['شكرا', 'يسلمو', 'ممنون', 'رائع', 'ممتاز', 'جيد', 'تمام', 'ما قصرت', 'خدمة سريعة', 'بطل', 'كفو', 'حبيبي', 'يا ورد', 'اشكرك', 'يسعدك', 'يعطيك العافية', 'الله يبارك', 'ساعدتني', 'حليت المشكلة', 'منيح', 'كويس', 'فخم', 'من الاخر'];

async function rebalanceSentiments() {
    console.log('🔄 Rebalancing sentiments based on new logic...');

    // Fetch all messages to find positive cues
    const { data: messages } = await supabase.from('conversation_messages').select('conversation_id, content').eq('sender_type', 'customer');

    const positiveConvs = new Set();
    messages.forEach(m => {
        if (m.content && POSITIVE_WORDS.some(word => m.content.includes(word))) {
            positiveConvs.add(m.conversation_id);
        }
    });

    console.log(`✨ Found ${positiveConvs.size} potentially positive conversations.`);

    if (positiveConvs.size > 0) {
        // Update those conversations to POSITIVE if they aren't already flagged as fraud
        const { error } = await supabase
            .from('conversations')
            .update({ sentiment: 'positive', category: 'شكر وتقدير' })
            .in('id', Array.from(positiveConvs))
            .not('category', 'eq', 'احتيال');

        if (error) console.error('Error updating:', error);
        else console.log('✅ Successfully rebalanced old data.');
    }

    process.exit(0);
}

rebalanceSentiments();
