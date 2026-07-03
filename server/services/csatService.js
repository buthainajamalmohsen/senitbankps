const { supabase } = require('../config');

/**
 * خدمة استبيان رضا العملاء (CSAT).
 * عند حل المحادثة يُرسل للعميل طلب تقييم من 1 إلى 5 عبر واتساب،
 * وأول رد رقمي منه يُلتقط كتقييم حقيقي (لا يمرّ على البوت ولا تحليل المشاعر).
 * التخزين في conversations.metadata (csat_pending / csat_score / csat_rated_at)
 * حتى لا نحتاج أي تعديل على مخطط قاعدة البيانات.
 */

const CSAT_WINDOW_MS = 48 * 60 * 60 * 1000; // صلاحية الاستبيان: 48 ساعة

const SURVEY_TEXT =
    'يسعدنا خدمتك في البنك الإسلامي الفلسطيني 🌟\n' +
    'كيف تقيّم تجربتك معنا في هذه المحادثة؟\n\n' +
    'أرسل رقماً من 1 إلى 5\n' +
    '(1 = غير راضٍ، 5 = راضٍ جداً)';

const THANKS_HIGH = 'شكراً جزيلاً لتقييمك 🌟 سعداء بخدمتك دائماً!';
const THANKS_LOW =
    'شكراً لتقييمك، ونعتذر إن كانت التجربة أقل من توقعاتك 🙏\n' +
    'ملاحظتك وصلت للفريق المختص وسنعمل على التحسين.';

/** تحويل الأرقام العربية-الهندية (٠-٩ / ۰-۹) إلى لاتينية */
function normalizeDigits(str) {
    return (str || '')
        .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
        .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0));
}

/**
 * استخراج تقييم 1–5 من رسالة قصيرة.
 * نتشدد بالطول حتى لا نلتقط رقماً من رسالة عادية («بدي 5 شيكات» ليست تقييماً).
 */
function parseRating(text) {
    const t = normalizeDigits(text).trim();
    if (t.length > 12) return null;
    const m = t.match(/^[^0-9]{0,10}([1-5])(?:\s*\/\s*5)?[^0-9]{0,6}$/);
    return m ? Number(m[1]) : null;
}

/**
 * إرسال طلب التقييم لمحادثة تم حلّها.
 * يتجاهل بصمت إذا سبق التقييم أو سبق إرسال الطلب (idempotent).
 */
async function requestCsat(conversationId) {
    const { data: conv, error } = await supabase
        .from('conversations')
        .select('id, customer_phone, metadata')
        .eq('id', conversationId)
        .single();

    if (error || !conv?.customer_phone) throw new Error('Conversation not found or has no phone');

    const meta = conv.metadata || {};
    if (meta.csat_score || meta.csat_pending) {
        return { skipped: true, reason: meta.csat_score ? 'already_rated' : 'already_pending' };
    }

    const { sendWhatsAppMessage } = require('./whatsappService');
    await sendWhatsAppMessage(conv.customer_phone, SURVEY_TEXT, conversationId, '🤖 المساعد الآلي');

    await supabase
        .from('conversations')
        .update({ metadata: { ...meta, csat_pending: true, csat_requested_at: new Date().toISOString() } })
        .eq('id', conversationId);

    console.log(`📊 [CSAT] Survey sent for conversation ${conversationId}`);
    return { sent: true };
}

/**
 * محاولة التقاط رد العميل كتقييم CSAT.
 * تُستدعى في أول مسار الرسائل الواردة، قبل منطق الجلسات والبوت.
 * ترجع true إذا التُقط التقييم (المعالجة انتهت هنا)، وfalse ليكمل المسار الطبيعي.
 */
async function tryCaptureCsatReply(senderPhone, text) {
    try {
        const rating = parseRating(text);
        if (!rating) return false;

        // آخر محادثة لهذا العميل عليها استبيان معلّق ضمن نافذة الصلاحية
        const { data: convs } = await supabase
            .from('conversations')
            .select('id, metadata, customer_name')
            .eq('customer_phone', senderPhone)
            .order('created_at', { ascending: false })
            .limit(5);

        const pending = (convs || []).find(c => {
            const m = c.metadata || {};
            if (!m.csat_pending || m.csat_score) return false;
            const requestedAt = m.csat_requested_at ? new Date(m.csat_requested_at).getTime() : 0;
            return Date.now() - requestedAt <= CSAT_WINDOW_MS;
        });

        if (!pending) return false;

        const meta = pending.metadata || {};

        // حفظ رد العميل كرسالة في نفس المحادثة (توثيق)
        await supabase.from('conversation_messages').insert({
            conversation_id: pending.id,
            content: text,
            sender_type: 'customer',
            sender_name: pending.customer_name || 'Customer',
            sent_at: new Date()
        });

        // تسجيل التقييم
        await supabase
            .from('conversations')
            .update({
                metadata: {
                    ...meta,
                    csat_pending: false,
                    csat_score: rating,
                    csat_rated_at: new Date().toISOString()
                }
            })
            .eq('id', pending.id);

        // شكر العميل
        const { sendWhatsAppMessage } = require('./whatsappService');
        await sendWhatsAppMessage(
            senderPhone,
            rating >= 3 ? THANKS_HIGH : THANKS_LOW,
            pending.id,
            '🤖 المساعد الآلي'
        );

        // تقييم منخفض → إشعار فوري للمشرفين
        if (rating <= 2) {
            try {
                const { sendNotification } = require('./aiService');
                await sendNotification(
                    pending.id,
                    `قيّم العميل تجربته بـ ${rating}/5 — تحتاج متابعة.`,
                    'warning',
                    `📉 تقييم منخفض من ${pending.customer_name || senderPhone}`
                );
            } catch (e) {
                console.warn('⚠️ [CSAT] Low-score notification failed:', e.message);
            }
        }

        console.log(`📊 [CSAT] Captured rating ${rating}/5 for conversation ${pending.id}`);
        return true;
    } catch (err) {
        // أي خطأ هنا يجب ألا يعطّل مسار الرسائل الطبيعي
        console.error('❌ [CSAT] Capture error:', err.message);
        return false;
    }
}

module.exports = { requestCsat, tryCaptureCsatReply, parseRating };
