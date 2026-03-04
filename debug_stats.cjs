const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: 'server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function debugKhaledStats() {
    const khaledUid = 'd04a347f-0d4d-4863-81cb-7b59d2e3b321';

    console.log('--- Checking Khaled Stats ---');
    console.log('User ID:', khaledUid);

    const { data: convs, error } = await supabase
        .from('conversations')
        .select('id, user_id, overall_score, status, created_at')
        .eq('user_id', khaledUid);

    if (error) {
        console.error('Error fetching conversations:', error);
        return;
    }

    console.log(`Total conversations found for Khaled: ${convs.length}`);
    if (convs.length > 0) {
        console.log('First 2 samples:', JSON.stringify(convs.slice(0, 2), null, 2));
    }

    // Check if bucket exists
    const { data: buckets, error: bError } = await supabase.storage.listBuckets();
    console.log('Available buckets:', buckets?.map(b => b.name));

    // Check if 'avatars' is public
    const avatarsBucket = buckets?.find(b => b.name === 'avatars');
    console.log('Avatars bucket is public:', avatarsBucket?.public);
}

debugKhaledStats();
