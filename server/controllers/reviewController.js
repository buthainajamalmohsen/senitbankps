const { supabase } = require('../config');
const { computeScorecard, periodRange, getSampleConversations } = require('../services/employeePerformanceService');
const { generateReviewNarrative } = require('../services/aiService');

const VALID_STATUSES = ['draft', 'reviewed', 'confirmed'];
const VALID_PERIODS = ['week', 'month', 'quarter', 'all'];

/**
 * تواريخ الفترة: إما صريحة (periodStart/periodEnd من المدير) أو عبر كلمة period
 * (نفس منطق periodRange المستخدم بلوحة الأداء وGetGlobalStats — حتى ما ينكرر افتراضي
 * مختلف هون يخلي المراجعة تفشل بسبب نافذة زمنية أضيق مما هو معروض فعلياً بالشاشة).
 * افتراضياً 'all': بيانات المنصة تراكمية من فترة طويلة (راجع نفس الملاحظة بـEmployeePerformance.tsx).
 */
function resolvePeriodDates({ periodStart, periodEnd, period } = {}) {
    if (periodStart || periodEnd) {
        const end = periodEnd ? new Date(periodEnd) : new Date();
        const start = periodStart ? new Date(periodStart) : new Date(0);
        return { start, end };
    }
    const { start, end } = periodRange(VALID_PERIODS.includes(period) ? period : 'all');
    return { start, end };
}

/**
 * ينشئ مراجعة أداء رسمية (draft) للموظف: السكور والتفصيل محسوبان حتمياً من
 * employeePerformanceService، مش تخمين نص حر — employee_id جاي من route param
 * دايماً معرّف (يصلّح باغ الحفظ الصامت القديم بـwhatsappController.handleEvaluation).
 * النص الوصفي (summary/strengths/improvements) يتولّد من الذكاء الاصطناعي بالاعتماد على
 * نفس الأرقام المحسوبة + عيّنة محادثات حقيقية — بدون درجة رقمية منه (السكور مثبّت مسبقاً).
 * فشل توليد النص لا يوقف إنشاء المراجعة (نص فاضٍ يقدر المدير يعبّيه يدوياً بدلاً منه).
 */
const createReview = async (req, res) => {
    try {
        const employeeId = req.params.id;
        const { start, end } = resolvePeriodDates(req.body);

        const scorecard = await computeScorecard(employeeId, start, end);
        if (!scorecard.reliable) {
            return res.status(400).json({
                error: 'لا توجد بيانات كافية لهذا الموظف بالفترة المحددة لتوليد مراجعة موثوقة',
                totalConversations: scorecard.totalConversations
            });
        }

        const [{ data: profile }, sampleConversations] = await Promise.all([
            supabase.from('profiles').select('full_name').eq('user_id', employeeId).maybeSingle(),
            getSampleConversations(employeeId, start).catch(() => [])
        ]);

        const narrative = await generateReviewNarrative(profile?.full_name || 'الموظف', scorecard, sampleConversations);

        const { data, error } = await supabase.from('evaluations').insert({
            employee_id: employeeId,
            supervisor_id: req.user.id,
            overall_score: scorecard.score / 10,
            score_breakdown: scorecard.breakdown,
            period_start: start.toISOString().slice(0, 10),
            period_end: end.toISOString().slice(0, 10),
            summary: narrative?.summary || null,
            strengths: narrative?.strengths || null,
            improvements: narrative?.improvements || null,
            status: 'draft'
        }).select().single();

        if (error) throw error;
        res.json({ success: true, review: data });
    } catch (error) {
        console.error('❌ [Review] createReview error:', error.message);
        res.status(500).json({ error: error.message });
    }
};

const listReviews = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('evaluations')
            .select('*')
            .eq('employee_id', req.params.id)
            .order('created_at', { ascending: false });
        if (error) throw error;
        res.json({ reviews: data || [] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

/** تعديل يدوي من المدير: النص الوصفي والحالة فقط — overall_score يبقى للقراءة فقط (محسوب) */
const updateReview = async (req, res) => {
    try {
        const { summary, strengths, improvements, status } = req.body || {};
        const update = { updated_at: new Date().toISOString() };

        if (typeof summary === 'string') update.summary = summary.slice(0, 2000);
        if (Array.isArray(strengths)) update.strengths = strengths.slice(0, 20);
        if (Array.isArray(improvements)) update.improvements = improvements.slice(0, 20);
        if (status !== undefined) {
            if (!VALID_STATUSES.includes(status)) {
                return res.status(400).json({ error: `status يجب أن يكون واحداً من: ${VALID_STATUSES.join(', ')}` });
            }
            update.status = status;
        }

        const { data, error } = await supabase
            .from('evaluations')
            .update(update)
            .eq('id', req.params.reviewId)
            .select()
            .single();
        if (error) throw error;
        res.json({ success: true, review: data });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

module.exports = { createReview, listReviews, updateReview };
