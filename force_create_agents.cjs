const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './server/.env' });

// Use SERVICE_ROLE_KEY to have admin privileges
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
});

const agents = [
    { name: "Rana Ahmad", email: "rana.ahmad@pib.ps" },
    { name: "Adham Kittani", email: "adham.kittani@pib.ps" },
    { name: "Mohammad Saleh", email: "mohammad.saleh@pib.ps" }
];

async function forceCreateAgents() {
    console.log('🚀 Force creating agents from dataset into Auth and Profiles...');

    for (const agent of agents) {
        console.log(`\n👤 Processing: ${agent.name}`);

        // 1. Try to find user by email
        const { data: users, error: listError } = await supabase.auth.admin.listUsers();
        if (listError) {
            console.error('❌ Error listing users:', listError.message);
            return;
        }

        let user = users.users.find(u => u.email === agent.email);

        if (!user) {
            const defaultPassword = process.env.SEED_DEFAULT_PASSWORD;
            if (!defaultPassword) {
                throw new Error('Missing SEED_DEFAULT_PASSWORD environment variable.');
            }
            console.log(`➕ Creating auth user for ${agent.email}...`);
            const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
                email: agent.email,
                password: defaultPassword,
                email_confirm: true,
                user_metadata: { full_name: agent.name }
            });

            if (createError) {
                console.error(`❌ Error creating user ${agent.name}:`, createError.message);
                continue;
            }
            user = newUser.user;
            console.log(`✅ Auth user created: ${user.id}`);
        } else {
            console.log(`ℹ️ Auth user already exists: ${user.id}`);
        }

        // 2. Ensure profile exists and is linked
        console.log(`📝 Syncing profile for ${agent.name}...`);
        const { error: profileError } = await supabase
            .from('profiles')
            .upsert({
                user_id: user.id,
                full_name: agent.name,
                email: agent.email,
                department: 'خدمة العملاء'
            }, { onConflict: 'user_id' });

        if (profileError) {
            console.error(`❌ Error syncing profile for ${agent.name}:`, profileError.message);
        } else {
            // 3. Assign role 'employee'
            console.log(`🔑 Assigning role 'employee' to ${agent.name}...`);
            await supabase.from('user_roles').delete().eq('user_id', user.id);
            const { error: roleError } = await supabase
                .from('user_roles')
                .insert({
                    user_id: user.id,
                    role: 'employee'
                });

            if (roleError) console.error(`❌ Error assigning role:`, roleError.message);
            else console.log(`⭐ Success for ${agent.name}`);
        }
    }
    console.log('\n✨ All dataset agents are now real users in the system!');
}

forceCreateAgents();
