/**
 * سكريبت one-off لمسح صفوف evaluations التجريبية (جاية من seed_evaluations.js القديم —
 * أسماء وIDs موظفين مزيفة وسكورات Math.random). يُشغَّل مرة واحدة بعد نشر migration
 * 20260809190000_employee_performance_v2.sql، قبل ما تبلش المراجعات الرسمية الحقيقية
 * تتكتب بنفس الجدول عن طريق POST /api/employees/:id/reviews.
 *
 * تشغيل: node server/scripts/clean_fake_evaluations.js
 */

require('dotenv').config({ path: './server/.env' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function clean() {
    const { data: existing, error: readError } = await supabase
        .from('evaluations')
        .select('id, employee_id, overall_score');

    if (readError) {
        console.error('❌ فشل قراءة جدول evaluations:', readError.message);
        process.exit(1);
    }

    console.log(`🔍 وجدت ${existing?.length || 0} صف بجدول evaluations.`);
    if (!existing || existing.length === 0) {
        console.log('✅ الجدول فاضي أصلاً — ما في شي للمسح.');
        return;
    }

    const { error: deleteError } = await supabase
        .from('evaluations')
        .delete()
        .not('id', 'is', null); // يمسح كل الصفوف

    if (deleteError) {
        console.error('❌ فشل المسح:', deleteError.message);
        process.exit(1);
    }

    console.log(`🧹 تم مسح ${existing.length} صف تجريبي من evaluations.`);
    console.log('✨ الجدول جاهز يستقبل مراجعات رسمية حقيقية عن طريق POST /api/employees/:id/reviews.');
}

clean();
