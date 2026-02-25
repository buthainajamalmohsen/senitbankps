const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const agents = ["Rana Ahmad", "Adham Kittani", "Mohammad Saleh"];

async function createAgentProfiles() {
    console.log('👥 Creating/Updating profiles for dataset agents...');

    for (const name of agents) {
        // We use derived UUIDs based on names for consistency if we run multiple times
        // In a real app, these would be real auth users, but here we force them into profiles
        // for the dashboard to display them.
        const dummyEmail = `${name.toLowerCase().replace(' ', '.')}@pib.ps`;

        // First check if exists by email
        const { data: existing } = await supabase
            .from('profiles')
            .select('user_id')
            .eq('email', dummyEmail)
            .maybeSingle();

        if (existing) {
            console.log(`ℹ️ Agent ${name} already exists. Updating...`);
            await supabase.from('profiles').update({ full_name: name, department: 'خدمة العملاء' }).eq('user_id', existing.user_id);
        } else {
            console.log(`✨ Creating new profile for agent: ${name}`);
            // Note: In strict RLS environments, this might fail if it doesn't exist in auth.users
            // However, we are using the SERVICE_ROLE_KEY which bypasses RLS.
            const { error } = await supabase.from('profiles').insert({
                user_id: crypto.randomUUID(), // Generating a random UUID for the profile
                full_name: name,
                email: dummyEmail,
                department: 'خدمة العملاء'
            });
            if (error) console.error(`❌ Error creating ${name}:`, error.message);
        }
    }
    console.log('✅ Agent profiles sync done.');
}

createAgentProfiles();
