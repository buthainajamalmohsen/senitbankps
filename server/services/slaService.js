const { supabase } = require('../config');

/**
 * مراقب اتفاقية مستوى الخدمة (SLA).
 * كل دقيقة: يفحص المحادثات المفتوحة التي آخر رسالة فيها من العميل بلا رد موظف/بوت.
 *  - تجاوز حد التحذير  → إشعار warning للمشرفين والموظف المسؤول (مرة واحدة لكل رسالة).
 *  - تجاوز الحد الحرج → إشعار urgent (مرة واحدة لكل رسالة).
 * منع التكرار عبر metadata.sla_notified_for (طابع رسالة العميل التي نُبّه عليها).
 * العتبات قابلة للضبط من system_settings (key='sla_settings') وإلا فالافتراضي 5/15 دقيقة.
 */

const CHECK_INTERVAL_MS = 60 * 1000;
const DEFAULTS = { warn_minutes: 5, critical_minutes: 15 };

// حماية من عاصفة التنبيهات:
//  - المحادثات الراكدة (عميل ينتظر منذ أكثر من STALE_HOURS) تُعلَّم بصمت بلا إشعار
//    (تراكمات قديمة من قبل تفعيل المراقب — إشعارها دفعة واحدة يغرق اللوحة).
//  - حد أقصى للإشعارات في كل جولة فحص.
const STALE_HOURS = 24;
const MAX_ALERTS_PER_SWEEP = 5;

async function getThresholds() {
    try {
        const { data } = await supabase
            .from('system_settings')
            .select('value')
            .eq('key', 'sla_settings')
            .maybeSingle();
        const v = data?.value || {};
        return {
            warn_minutes: Number(v.warn_minutes) > 0 ? Number(v.warn_minutes) : DEFAULTS.warn_minutes,
            critical_minutes: Number(v.critical_minutes) > 0 ? Number(v.critical_minutes) : DEFAULTS.critical_minutes,
        };
    } catch {
        return { ...DEFAULTS };
    }
}

async function checkSla() {
    try {
        const { warn_minutes, critical_minutes } = await getThresholds();
        const now = Date.now();

        // المحادثات المفتوحة فقط (open = نشطة على اللوحة)
        const { data: convs, error } = await supabase
            .from('conversations')
            .select('id, customer_name, customer_phone, user_id, metadata, conversation_messages(sender_type, sent_at)')
            .eq('status', 'open')
            .limit(200);

        if (error || !convs) return;

        let alertsSent = 0;

        for (const conv of convs) {
            const msgs = (conv.conversation_messages || [])
                .filter(m => m.sent_at)
                .sort((a, b) => new Date(b.sent_at) - new Date(a.sent_at));
            const lastMsg = msgs[0];

            // لا رسائل، أو آخر رسالة من الموظف/البوت → لا انتظار؛ ننظف أي علامة قديمة
            if (!lastMsg || lastMsg.sender_type !== 'customer') continue;

            const waitedMin = (now - new Date(lastMsg.sent_at).getTime()) / 60000;
            if (waitedMin < warn_minutes) continue;

            const meta = conv.metadata || {};
            const level = waitedMin >= critical_minutes ? 'critical' : 'warn';
            const marker = `${lastMsg.sent_at}|${level}`;

            // محادثة راكدة (تراكم قديم) → علّمها بصمت بلا إشعار
            if (waitedMin > STALE_HOURS * 60) {
                if (meta.sla_notified_for !== marker) {
                    await supabase.from('conversations')
                        .update({ metadata: { ...meta, sla_notified_for: marker } })
                        .eq('id', conv.id);
                }
                continue;
            }

            // بلغنا سقف الإشعارات لهذه الجولة → الباقي بالجولة القادمة
            if (alertsSent >= MAX_ALERTS_PER_SWEEP) continue;

            // نُبّه على هذه الرسالة بنفس المستوى سابقاً → تخطَّ
            if (meta.sla_notified_for === marker) continue;
            // سبق إرسال التحذير لنفس الرسالة ولم نصل للحرج بعد → تخطَّ
            if (level === 'warn' && meta.sla_notified_for === `${lastMsg.sent_at}|critical`) continue;

            const customer = conv.customer_name || conv.customer_phone || 'عميل';
            const minutes = Math.floor(waitedMin);

            try {
                const { sendNotification } = require('./aiService');
                if (level === 'critical') {
                    await sendNotification(
                        conv.id,
                        `العميل ${customer} ينتظر الرد منذ ${minutes} دقيقة! تدخل فوري مطلوب.`,
                        'urgent',
                        `🚨 تجاوز حد الاستجابة (${minutes} د)`
                    );
                } else {
                    await sendNotification(
                        conv.id,
                        `العميل ${customer} بانتظار الرد منذ ${minutes} دقائق.`,
                        'warning',
                        `⏳ محادثة بلا رد (${minutes} د)`
                    );
                }
            } catch (e) {
                console.warn('⚠️ [SLA] Notification failed:', e.message);
                continue; // لا نعلّم المحادثة حتى تنجح المحاولة القادمة
            }

            await supabase
                .from('conversations')
                .update({ metadata: { ...meta, sla_notified_for: marker } })
                .eq('id', conv.id);

            alertsSent++;
            console.log(`⏳ [SLA] ${level} alert for conversation ${conv.id} (${minutes} min waiting).`);
        }
    } catch (err) {
        console.error('❌ [SLA] Check error:', err.message);
    }
}

let timer = null;

/** تشغيل المراقب (تُستدعى مرة واحدة عند إقلاع السيرفر) */
function startSlaMonitor() {
    if (timer) return;
    timer = setInterval(checkSla, CHECK_INTERVAL_MS);
    // فحص أول بعد 30 ثانية من الإقلاع
    setTimeout(checkSla, 30 * 1000);
    console.log(`⏳ [SLA] Monitor started (every ${CHECK_INTERVAL_MS / 1000}s, thresholds from system_settings or ${DEFAULTS.warn_minutes}/${DEFAULTS.critical_minutes} min).`);
}

module.exports = { startSlaMonitor, checkSla };
