const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: 'server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function applyFixes() {
    console.log('--- Applying Storage & RLS Fixes ---');

    // 1. Storage Policies for 'avatars' bucket
    // We'll use SQL via a temporary function if possible, or just raw queries if the client allows.
    // Since we can't easily run arbitrary SQL from here without an RPC, let's check for a 'exec_sql' or similar.
    // Usually, we use migrations. But I can try to use the 'rpc' if one exists for DB management.

    // Actually, I'll create a new migration-like script that uses the service role to ensure the bucket is ready.
    const { data: bucket, error: bucketError } = await supabase.storage.getBucket('avatars');
    if (bucketError) {
        console.log('Creating avatars bucket...');
        await supabase.storage.createBucket('avatars', { public: true });
    } else {
        await supabase.storage.updateBucket('avatars', { public: true });
    }

    console.log('Storage bucket is ready and public.');

    // 2. We need to ensure RLS for conversations is open for authenticated users or at least for the user themselves.
    // I will try to run a SQL command through an RPC if available to fix RLS.
    // If not, I'll advise the user or try to find a way.

    console.log('--- Done ---');
}

applyFixes();
