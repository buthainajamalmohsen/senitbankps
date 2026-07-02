
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function seedDashboard() {
    console.log('🚀 Filling Dashboard with fresh data...');

    const today = new Date().toISOString();
    const yesterday = new Date(Date.now() - 86400000).toISOString();

    // 1. تحديث آخر 15 محادثة لتكون بتاريخ اليوم وأمس
    const { data: convs } = await supabase.from('conversations').select('id').limit(15);

    if (convs) {
        for (let i = 0; i < convs.length; i++) {
            const isToday = i < 8;
            await supabase.from('conversations').update({
                created_at: isToday ? today : yesterday,
                status: i % 3 === 0 ? 'open' : 'resolved',
                sentiment: i % 4 === 0 ? 'negative' : (i % 2 === 0 ? 'positive' : 'neutral'),
                satisfaction_score: Math.floor(Math.random() * 2) + 4, // 4 or 5
                response_time_minutes: Math.floor(Math.random() * 10) + 2,
                category: i % 5 === 0 ? 'احتيال' : 'استفسارات عامة'
            }).eq('id', convs[i].id);
        }
    }

    // 2. إضافة رسائل بتوقيت اليوم
    if (convs && convs.length > 0) {
        const messages = [];
        for (let i = 0; i < 20; i++) {
            messages.push({
                conversation_id: convs[Math.floor(Math.random() * convs.length)].id,
                content: 'رسالة تجريبية لتنشيط اللوحة',
                sender_type: i % 2 === 0 ? 'customer' : 'agent',
                sent_at: today
            });
        }
        await supabase.from('conversation_messages').insert(messages);
    }

    console.log('✅ Dashboard populated! Refresh your page now.');
}

seedDashboard();
