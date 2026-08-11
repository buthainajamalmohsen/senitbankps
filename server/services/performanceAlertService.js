const { supabase } = require('../config');
const { getSystemSetting } = require('../utils/settings');
const { listAllEmployeeScorecards } = require('./employeePerformanceService');

/**
 * تنبيهات تراجع أداء الموظفين — تفحص السكور المحسوب حتمياً (نفس مصدر لوحة أداء الموظفين)
 * لآخر أسبوع، وتنبّه المدراء/الأدمن لو موظف تحت حد أدنى أو تراجع بشكل ملحوظ عن الأسبوع
 * اللي قبله. تُستدعى يومياً من نفس جدولة الملخص اليومي (index.js).
 */

const DEFAULT_ALERT_SETTINGS = { enabled: true, score_threshold: 50, trend_drop_threshold: 15 };

async function getAlertSettings() {
    return getSystemSetting('performance_alert_settings', DEFAULT_ALERT_SETTINGS);
}

async function checkPerformanceAlerts() {
    try {
        const settings = await getAlertSettings();
        if (!settings.enabled) return;

        const scoreThreshold = Number(settings.score_threshold) || DEFAULT_ALERT_SETTINGS.score_threshold;
        const trendDropThreshold = Number(settings.trend_drop_threshold) || DEFAULT_ALERT_SETTINGS.trend_drop_threshold;

        // فترة أسبوع فقط (مش نفس "كل الفترات" الافتراضية بالداشبورد) — التنبيه غايته يلتقط
        // تراجع حديث فعلي، مش يحكم على أداء تاريخي تراكمي
        const scorecards = await listAllEmployeeScorecards('week');

        const flagged = scorecards.filter(s => s.reliable && (
            s.score < scoreThreshold ||
            (s.trend !== null && s.trend <= -trendDropThreshold)
        ));

        if (!flagged.length) {
            console.log('📈 [Performance Alerts] لا يوجد موظفون بحاجة تنبيه هالفحص.');
            return;
        }

        const { data: managers } = await supabase.from('user_roles').select('user_id').in('role', ['manager', 'admin']);
        if (!managers?.length) return;

        for (const emp of flagged) {
            const reasons = [];
            if (emp.score < scoreThreshold) {
                reasons.push(`السكور ${emp.score}% تحت الحد الأدنى (${scoreThreshold}%)`);
            }
            if (emp.trend !== null && emp.trend <= -trendDropThreshold) {
                reasons.push(`تراجع ${Math.abs(emp.trend)}% عن الأسبوع السابق`);
            }

            // النوع محصور بـ('urgent','message','success') حسب قيد قاعدة البيانات — 'urgent' الأنسب لتنبيه فعلي
            const rows = managers.map(m => ({
                user_id: m.user_id,
                type: 'urgent',
                title: `📉 تراجع أداء: ${emp.name}`,
                message: reasons.join(' — '),
                is_read: false,
                action_tab: 'evaluation'
            }));

            const { error } = await supabase.from('notifications').insert(rows);
            if (error) console.error('❌ [Performance Alerts] فشل إرسال إشعار:', error.message);
            else console.log(`📉 [Performance Alerts] نُبّه المدراء بخصوص ${emp.name}: ${reasons.join(' — ')}`);
        }
    } catch (err) {
        console.error('❌ [Performance Alerts] Check error:', err.message);
    }
}

module.exports = { checkPerformanceAlerts, getAlertSettings };
