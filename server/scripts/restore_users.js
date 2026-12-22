const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

const users = [
    { email: 'adham.kittani@pib.ps',    full_name: 'عدهم كتاني',      role: 'employee' },
    { email: 'khaled.mansour@pib.ps',   full_name: 'خالد منصور',      role: 'manager'  },
    { email: 'mohammad.saleh@pib.ps',   full_name: 'محمد صالح',       role: 'employee' },
    { email: 'rana.ahmad@pib.ps',       full_name: 'رنا أحمد',        role: 'employee' },
    { email: 'admin@pib.ps',            full_name: 'المدير العام',     role: 'admin'    },
    { email: 'buthaina.mohsen@pib.ps',  full_name: 'بثينة محسن',      role: 'employee' },
];

const PASSWORD = process.env.SEED_DEFAULT_PASSWORD;
if (!PASSWORD) {
    console.error('❌ Missing SEED_DEFAULT_PASSWORD environment variable.');
    process.exit(1);
}

async function restoreUsers() {
    console.log('🔄 بدء استعادة المستخدمين...\n');

    for (const u of users) {
        // 1. إنشاء المستخدم في auth
        const { data, error } = await supabase.auth.admin.createUser({
            email: u.email,
            password: PASSWORD,
            email_confirm: true,
            user_metadata: { full_name: u.full_name },
        });

        if (error) {
            console.error(`❌ فشل إنشاء ${u.email}: ${error.message}`);
            continue;
        }

        const userId = data.user.id;
        console.log(`✅ تم إنشاء: ${u.email} (${userId})`);

        // 2. إنشاء profile
        const { error: profileError } = await supabase.from('profiles').upsert({
            user_id: userId,
            full_name: u.full_name,
            email: u.email,
            status: 'active',
        }, { onConflict: 'user_id' });

        if (profileError) console.error(`   ⚠️ خطأ في profile: ${profileError.message}`);
        else console.log(`   ✔ Profile تم`);

        // 3. تعيين الدور
        const { error: roleError } = await supabase.from('user_roles').upsert({
            user_id: userId,
            role: u.role,
        }, { onConflict: 'user_id' });

        if (roleError) console.error(`   ⚠️ خطأ في role: ${roleError.message}`);
        else console.log(`   ✔ Role: ${u.role}\n`);
    }

    console.log('🎉 انتهت الاستعادة!');
}

restoreUsers();
