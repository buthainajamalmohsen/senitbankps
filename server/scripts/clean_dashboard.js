
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function cleanAndReseed() {
    console.log('🧹 Clearing all recent messages and setting exactly 15 realistic ones...');

    const now = new Date();
    const fortyEightHoursAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);

    // 1. حذف جميع الرسائل من آخر 48 ساعة لتنظيف الساحة تماماً
    const { error: deleteError } = await supabase.from('conversation_messages')
        .delete()
        .gte('sent_at', fortyEightHoursAgo.toISOString());

    if (deleteError) console.error('Delete error:', deleteError);

    // 2. جلب بعض المحادثات لتوزيع الرسائل عليها
    const { data: convs } = await supabase.from('conversations').select('id, customer_name').limit(5);

    if (convs && convs.length > 0) {
        console.log(`📝 Inserting 15 fresh messages into ${convs.length} active conversations...`);
        const messages = [];
        const contents = [
            'مرحبا، كيف حالكم؟',
            'بدي أسأل عن رصيدي',
            'أهلاً بك، كيف يمكننا مساعدتك اليوم؟',
            'عندي مشكلة في التحويل البنكي',
            'ولا يهمك، شو رقم المعاملة؟',
            'الرقم هو 123456',
            'تمام، جاري الفحص الآن',
            'شكراً لكم على الرد السريع',
            'العفو، دائماً في الخدمة',
            'بقدر أفتح حساب جديد أونلاين؟',
            'نعم، من خلال تطبيقنا بكل سهولة',
            'شكراً، بدي أجرب هسا',
            'ليش التطبيق بعلق؟',
            'نعتذر، يرجى تحديث التطبيق لأحدث نسخة',
            'تمام، رح أحدثه'
        ];

        for (let i = 0; i < 15; i++) {
            // نوزع الرسائل في آخر 3 ساعات لتبدو نشطة جداً الآن
            const randomTime = new Date(now.getTime() - Math.random() * 3 * 3600 * 1000);
            messages.push({
                conversation_id: convs[i % convs.length].id,
                content: contents[i % contents.length],
                sender_type: (i === 2 || i === 4 || i === 6 || i === 8 || i === 10 || i === 13) ? 'agent' : 'customer',
                sent_at: randomTime.toISOString(),
                sender_name: (i === 2 || i === 4 || i === 6 || i === 8 || i === 10 || i === 13) ? 'موظف السنتي بنك' : (convs[i % convs.length].customer_name || 'عميل')
            });
        }

        await supabase.from('conversation_messages').insert(messages);

        // 3. تحديث توقيت المحادثات نفسها لتبدو محدثة
        for (const conv of convs) {
            await supabase.from('conversations')
                .update({ created_at: now.toISOString(), status: 'open' })
                .eq('id', conv.id);
        }
    }

    console.log('✅ Success! Dashboard will now show exactly 15 messages for Today.');
}

cleanAndReseed();
