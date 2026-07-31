const { supabase } = require('../config');

/**
 * خدمة استبيان رضا العملاء (CSAT).
 * عند حل المحادثة يُرسل للعميل طلب تقييم من 1 إلى 5 عبر واتساب،
 * وأول رد رقمي منه يُلتقط كتقييم حقيقي (لا يمرّ على البوت ولا تحليل المشاعر).
 * التخزين في conversations.metadata (csat_pending / csat_score / csat_rated_at)
 * حتى لا نحتاج أي تعديل على مخطط قاعدة البيانات.
 */

const CSAT_WINDOW_MS = 48 * 60 * 60 * 1000; // صلاحية الاستبيان: 48 ساعة

// اسم البوت كما يُحفظ في sender_name (نفس القيمة في botService) — لتمييز رسائل البوت
const BOT_SENDER_NAME = '🤖 المساعد الآلي';

// مراقب الخمول: بعد كم دقيقة من سكوت العميل نرسل استبيان التقييم تلقائياً
const INACTIVITY_MINUTES = 7;
// إذا تجاهل العميل الاستبيان: نصبر دقيقة وحدة بعدها فقط ثم نقفل المحادثة (جلسة جديدة على نفس الرقم)
const CSAT_NO_RESPONSE_MINUTES = 1;
const CSAT_CHECK_INTERVAL_MS = 60 * 1000; // فحص كل دقيقة (مثل مراقب الـ SLA)
// لا نزعج العميل باستبيان متأخر لمحادثة راكدة من ساعات (تراكم قديم من قبل تفعيل المراقب)
const CSAT_STALE_HOURS = 6;
// حد أقصى للاستبيانات في كل جولة فحص — يمنع عاصفة إرسال عند أول إقلاع
const MAX_SURVEYS_PER_SWEEP = 10;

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

// عبارات تقييم نصية صريحة بدون أرقام (عبث متدرج أو تعبير طبيعي) → تُثبَّت مباشرة على أقصى/أدنى تقييم
const NEGATIVE_RATING_PHRASES = [
    'سالب مليون', 'سالب ١٠٠', 'سالب 100', 'أسوأ تقييم', 'اسوأ تقييم', 'أسوأ تجربة',
    'سيء جدا', 'سيئ جدا', 'سيء جداً', 'سيئ جداً', 'زبالة', 'مصيبة', 'وسخ'
];
const POSITIVE_RATING_PHRASES = [
    'ممتاز', 'رائع', 'تمام', 'كويس', 'منيح', 'عادي', 'جيد جدا', 'جيد جداً'
];

function matchesRatingPhrase(t, phrases) {
    return phrases.some(p => t === p || t.includes(p));
}

/**
 * استخراج تقييم 1–5 من رسالة قصيرة.
 * نتشدد بالطول حتى لا نلتقط رقماً من رسالة عادية («بدي 5 شيكات» ليست تقييماً).
 * الأرقام خارج المدى تُثبَّت (clamp): فوق 5 → 5 (تقييم كامل إيجابي)،
 * صفر أو أقل → 1 (سلبي) — بدل رفض الرد ومعاملته كرسالة عادية.
 * عبارات نصية صريحة (بدون رقم) مثل «سالب مليون» أو «ممتاز» تُثبَّت أيضاً على 1/5.
 */
function parseRating(text) {
    const t = normalizeDigits(text).trim();
    if (t.length > 20) return null;
    // نلتقط أي رقم صحيح لوحده (مع رموز محيطة بسيطة مثل «/10» أو نجمة)، ثم نثبّته على 1–5
    const m = t.match(/^[^0-9]{0,10}(\d{1,3})(?:\s*\/\s*\d{1,3})?[^0-9]{0,6}$/);
    if (m) {
        let n = Number(m[1]);
        if (n > 5) n = 5;
        if (n < 1) n = 1;
        return n;
    }
    if (matchesRatingPhrase(t, NEGATIVE_RATING_PHRASES)) return 1;
    if (matchesRatingPhrase(t, POSITIVE_RATING_PHRASES)) return 5;
    return null;
}

// قفل بالذاكرة لمنع إرسال استبيانين متزامنين لنفس المحادثة — المسارين (الزر اليدوي وجولة
// الخمول التلقائية كل دقيقة) بينداوا نفس requestCsat، ولو تصادف توقيتهم قريب من بعض (سيناريو
// شائع: الموظف يحلّ محادثة بالضبط لما توصل 7 دقايق خمول، نفس لحظة ما جولة الخمول بتفحصها)
// كان الاثنين يقروا الحالة "لسا ما انبعت" قبل ما أي منهم يكتب العلم، فيبعتوا استبيانين.
const csatRequestInProgress = new Set();

/**
 * إرسال طلب التقييم لمحادثة تم حلّها.
 * يتجاهل بصمت إذا سبق التقييم أو سبق إرسال الطلب (idempotent).
 */
async function requestCsat(conversationId) {
    if (csatRequestInProgress.has(conversationId)) {
        return { skipped: true, reason: 'already_pending' };
    }
    csatRequestInProgress.add(conversationId);

    try {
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

        // نسجّل العلم قبل الإرسال لا بعده: لو الإرسال فشل بعد هيك أسوأ حالة إنه العميل ما
        // يوصله استبيان (فوت بسيط)، بدل ما يوصله استبيانين لو صار خطأ بعد الإرسال قبل الحفظ.
        await supabase
            .from('conversations')
            .update({ metadata: { ...meta, csat_pending: true, csat_requested_at: new Date().toISOString() } })
            .eq('id', conversationId);

        const { sendWhatsAppMessage } = require('./whatsappService');
        await sendWhatsAppMessage(conv.customer_phone, SURVEY_TEXT, conversationId, '🤖 المساعد الآلي');

        console.log(`📊 [CSAT] Survey sent for conversation ${conversationId}`);
        return { sent: true };
    } finally {
        csatRequestInProgress.delete(conversationId);
    }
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

        // تسجيل التقييم وإقفال المحادثة (resolved): الجلسة انتهت بالتقييم،
        // وأي رسالة قادمة من نفس الرقم تفتح جلسة/محادثة جديدة نظيفة (انظر metaWhatsappController).
        // الإغلاق يمر من resolveConversation المركزية حتى يتولّد تقييم الـAI بنفس اللحظة
        // وتظهر خانة تقييم الموظف/المشرف بالداشبورد (راجع ratingService).
        const { resolveConversation } = require('./ratingService');
        await resolveConversation(pending.id, {
            metadata: {
                ...meta,
                csat_pending: false,
                csat_score: rating,
                csat_rated_at: new Date().toISOString()
            }
        });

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

/**
 * جولة رصد الخمول: يبحث عن المحادثات المفتوحة التي ردّ فيها البنك (بوت/موظف)
 * ثم سكت العميل مدة INACTIVITY_MINUTES دقيقة → يرسل لها استبيان التقييم تلقائياً.
 * تعمل دورياً عبر startCsatMonitor (كل دقيقة).
 */
async function sweepInactiveForCsat() {
    try {
        const now = Date.now();

        const { data: convs, error } = await supabase
            .from('conversations')
            .select('id, customer_phone, bot_escalated, metadata, conversation_messages(sender_type, sender_name, sent_at)')
            .eq('status', 'open')
            .limit(200);

        if (error || !convs) return;

        let sent = 0;

        for (const conv of convs) {
            if (sent >= MAX_SURVEYS_PER_SWEEP) break;
            if (!conv.customer_phone) continue;

            const meta = conv.metadata || {};
            if (meta.csat_score) continue; // سبق التقييم → خلص

            // استبيان معلّق بلا رد: نصبر دقيقة وحدة بس بعد إرساله ثم نقفل المحادثة
            // (csat_no_response) حتى ما تظل معلّقة، وأي رسالة جاية تفتح جلسة جديدة على نفس الرقم.
            if (meta.csat_pending) {
                const requestedAt = meta.csat_requested_at ? new Date(meta.csat_requested_at).getTime() : 0;
                if (requestedAt && (now - requestedAt) / 60000 >= CSAT_NO_RESPONSE_MINUTES) {
                    const { resolveConversation } = require('./ratingService');
                    await resolveConversation(conv.id, {
                        metadata: { ...meta, csat_pending: false, csat_no_response: true }
                    });
                    console.log(`📊 [CSAT] Survey unanswered ${CSAT_NO_RESPONSE_MINUTES}min for ${conv.id} — closed; next message starts a fresh session.`);
                }
                continue;
            }

            const msgs = (conv.conversation_messages || [])
                .filter(m => m.sent_at)
                .sort((a, b) => new Date(b.sent_at) - new Date(a.sent_at));
            const lastMsg = msgs[0];
            if (!lastMsg) continue;

            // آخر رسالة من العميل → هو ينتظر رداً، مش لحظة تقييم (هذي حالة SLA لا CSAT)
            if (lastMsg.sender_type === 'customer') continue;

            // محادثة محوّلة لموظف وآخر رسالة رسالة تحويل من البوت (الموظف لسا ما ردّ فعلياً)
            // → لا نستعجل التقييم قبل ما يخدمه الموظف
            if (conv.bot_escalated && lastMsg.sender_name === BOT_SENDER_NAME) continue;

            const idleMin = (now - new Date(lastMsg.sent_at).getTime()) / 60000;
            if (idleMin < INACTIVITY_MINUTES) continue;
            if (idleMin > CSAT_STALE_HOURS * 60) continue; // متأخر جداً — لا نزعج العميل

            try {
                const result = await requestCsat(conv.id);
                if (result?.sent) {
                    sent++;
                    console.log(`📊 [CSAT] Auto-survey after ${Math.floor(idleMin)}min idle for ${conv.id}.`);
                }
            } catch (e) {
                console.warn('⚠️ [CSAT] Auto-request failed:', e.message);
            }
        }
    } catch (err) {
        console.error('❌ [CSAT] Inactivity sweep error:', err.message);
    }
}

let csatTimer = null;

/** تشغيل مراقب الخمول (تُستدعى مرة واحدة عند إقلاع السيرفر) */
function startCsatMonitor() {
    if (csatTimer) return;
    csatTimer = setInterval(sweepInactiveForCsat, CSAT_CHECK_INTERVAL_MS);
    // فحص أول بعد 45 ثانية من الإقلاع (بعد استقرار الخدمات)
    setTimeout(sweepInactiveForCsat, 45 * 1000);
    console.log(`📊 [CSAT] Inactivity monitor started (survey after ${INACTIVITY_MINUTES}min of customer silence).`);
}

module.exports = { requestCsat, tryCaptureCsatReply, parseRating, sweepInactiveForCsat, startCsatMonitor };
