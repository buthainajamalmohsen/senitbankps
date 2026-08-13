const { supabase } = require('../config');
const { getSystemSetting } = require('../utils/settings');

/**
 * سكور أداء الموظف — معادلة موزونة حتمية مبنية على إشارات حقيقية موجودة أصلاً:
 * CSAT (تقييم عميل حقيقي عبر واتساب)، تقييم مشرف يدوي، تقييم AI تلقائي لكل محادثة،
 * الالتزام بوقت أول استجابة (نفس عتبة SLA)، ونسبة حل المحادثات.
 * لا تخمين LLM حر ولا Math.random — كل رقم قابل للتتبع لمصدره.
 */

const DEFAULT_WEIGHTS = {
    csat: 0.35,
    agent_rating: 0.25,
    ai_rating: 0.15,
    sla_compliance: 0.15,
    resolution_rate: 0.10,
    min_conversations: 5
};

// كاش قصير بالذاكرة للأوزان وعتبة SLA — computeScorecard بينادي عليهم بكل استدعاء، ولوحة
// أداء الموظفين بتحسب سكور 7 موظفين × فترتين (حالية/سابقة) = 14 استدعاء بنفس الطلب،
// فبدون كاش كنا نعمل 14+ رحلة DB لإعدادات ما بتتغيّر إلا نادراً. TTL قصير (30 ثانية) حتى
// لا يتأخر ظهور تعديل حقيقي للأوزان من صفحة الإعدادات أكتر من هيك.
const SETTINGS_CACHE_TTL_MS = 30_000;
let weightsCache = null;
let slaCache = null;

async function getWeights() {
    if (weightsCache && Date.now() - weightsCache.at < SETTINGS_CACHE_TTL_MS) return weightsCache.value;
    const value = await getSystemSetting('employee_evaluation_weights', DEFAULT_WEIGHTS);
    weightsCache = { value, at: Date.now() };
    return value;
}

/** يُستدعى بعد حفظ أوزان جديدة من واجهة الإعدادات حتى ينعكس التغيير فوراً بدل انتظار TTL */
function invalidateWeightsCache() {
    weightsCache = null;
}

async function getSlaWarnMinutes() {
    if (slaCache && Date.now() - slaCache.at < SETTINGS_CACHE_TTL_MS) return slaCache.value;
    const settings = await getSystemSetting('sla_settings', { warn_minutes: 5, critical_minutes: 15 });
    const warn = Number(settings.warn_minutes);
    const value = warn > 0 ? warn : 5;
    slaCache = { value, at: Date.now() };
    return value;
}

function average(values) {
    if (!values.length) return null;
    return values.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * فجوة أول استجابة لمحادثة واحدة بالدقائق: من أول رسالة عميل لأول رد بعدها (موظف/بوت).
 * نفس منطق computeResponseGaps بـsrc/lib/dashboardData.ts، معاد كتابته هون للباك اند.
 */
function firstResponseMinutes(messages) {
    const sorted = [...(messages || [])].sort((a, b) => new Date(a.sent_at) - new Date(b.sent_at));
    const first = sorted.find(m => m.sender_type === 'customer');
    if (!first) return null;

    const firstTime = new Date(first.sent_at).getTime();
    const reply = sorted.find(m => m.sender_type !== 'customer' && new Date(m.sent_at).getTime() >= firstTime);
    if (!reply) return null;

    const minutes = (new Date(reply.sent_at).getTime() - firstTime) / 60000;
    return (minutes >= 0 && minutes < 24 * 60) ? minutes : null;
}

/** حدود فترة التقييم + الفترة السابقة المكافئة لحساب الاتجاه (trend) */
function periodRange(period, anchor = new Date()) {
    const end = new Date(anchor);
    if (period === 'all') return { start: new Date(0), end, prevStart: null, prevEnd: null };

    const daysByPeriod = { week: 7, month: 30, quarter: 90 };
    const days = daysByPeriod[period] || daysByPeriod.month;
    const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
    const prevEnd = new Date(start.getTime());
    const prevStart = new Date(start.getTime() - days * 24 * 60 * 60 * 1000);

    return { start, end, prevStart, prevEnd };
}

async function fetchEmployeeConversations(employeeId, start, end) {
    let query = supabase
        .from('conversations')
        .select('id, status, agent_rating, ai_rating, metadata, created_at, conversation_messages(sender_type, sent_at)')
        .eq('user_id', employeeId)
        .gte('created_at', start.toISOString());
    if (end) query = query.lt('created_at', end.toISOString());

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
}

/** عيّنة محادثات حقيقية بترانسكريبت كامل — لعرض تفاصيل الكرت أو لتغذية نص AI الوصفي بمراجعة رسمية */
async function getSampleConversations(employeeId, start, limit = 15) {
    const { data, error } = await supabase
        .from('conversations')
        .select('id, created_at, status, category, agent_rating, ai_rating, ai_rating_reason, metadata, conversation_messages(content, sender_type, sent_at)')
        .eq('user_id', employeeId)
        .gte('created_at', start.toISOString())
        .order('created_at', { ascending: false })
        .limit(limit);
    if (error) throw error;
    return data || [];
}

/** الأرقام الخام (متوسطات/نسب) من قائمة محادثات — يشترك فيها سكور موظف واحد وملخّص الفريق الكامل */
function aggregateMetrics(conversations, warnMinutes) {
    const total = conversations.length;

    const csatAvg = average(conversations.map(c => c.metadata?.csat_score).filter(v => typeof v === 'number' && v >= 1 && v <= 5));
    const agentRatingAvg = average(conversations.map(c => c.agent_rating).filter(v => typeof v === 'number'));
    const aiRatingAvg = average(conversations.map(c => c.ai_rating).filter(v => typeof v === 'number'));

    const responseMinutesList = conversations
        .map(c => firstResponseMinutes(c.conversation_messages))
        .filter(v => v !== null);
    const avgResponseMinutes = average(responseMinutesList);
    const slaCompliance = responseMinutesList.length
        ? (responseMinutesList.filter(m => m <= warnMinutes).length / responseMinutesList.length) * 100
        : null;

    const resolvedCount = conversations.filter(c => c.status === 'resolved').length;
    const resolutionRate = total ? (resolvedCount / total) * 100 : null;

    return { total, csatAvg, agentRatingAvg, aiRatingAvg, avgResponseMinutes, slaCompliance, resolutionRate };
}

/** لا استعلام قاعدة بيانات هون — دالة حسابية بحتة، فتقدر computeScoreHistory تعيد استخدامها
 * على أجزاء (buckets) من محادثات مجلوبة مسبقاً بدل ما تسوي استعلام DB منفصل لكل نافذة زمنية. */
function scorecardFromConversations(conversations, weights, warnMinutes) {
    const total = conversations.length;
    if (total === 0) {
        return {
            totalConversations: 0,
            reliable: false,
            score: null,
            breakdown: { csat: null, agentRating: null, aiRating: null, slaCompliance: null, resolutionRate: null },
            avgResponseMinutes: null
        };
    }

    const { csatAvg, agentRatingAvg, aiRatingAvg, avgResponseMinutes, slaCompliance, resolutionRate } = aggregateMetrics(conversations, warnMinutes);

    const components = [
        { value: csatAvg !== null ? csatAvg * 20 : null, weight: Number(weights.csat) || 0 },
        { value: agentRatingAvg !== null ? agentRatingAvg * 20 : null, weight: Number(weights.agent_rating) || 0 },
        { value: aiRatingAvg !== null ? aiRatingAvg * 20 : null, weight: Number(weights.ai_rating) || 0 },
        { value: slaCompliance, weight: Number(weights.sla_compliance) || 0 },
        { value: resolutionRate, weight: Number(weights.resolution_rate) || 0 }
    ].filter(c => c.value !== null);

    const weightSum = components.reduce((s, c) => s + c.weight, 0);
    const score = weightSum > 0
        ? Math.round(components.reduce((s, c) => s + c.value * c.weight, 0) / weightSum)
        : null;

    const minConversations = Number(weights.min_conversations) || DEFAULT_WEIGHTS.min_conversations;

    return {
        totalConversations: total,
        reliable: total >= minConversations && score !== null,
        score,
        breakdown: {
            csat: csatAvg,
            agentRating: agentRatingAvg,
            aiRating: aiRatingAvg,
            slaCompliance,
            resolutionRate
        },
        avgResponseMinutes
    };
}

/**
 * يحسب سكور موظف واحد لفترة زمنية محددة.
 * كل معيار ناقص (مثلاً ولا محادثة عليها agent_rating) يُستبعد من المعادلة وتُعاد
 * توزيع الأوزان على المتاح فقط — بدل قيمة افتراضية وهمية تحرّف السكور.
 */
async function computeScorecard(employeeId, start, end) {
    const [conversations, weights, warnMinutes] = await Promise.all([
        fetchEmployeeConversations(employeeId, start, end),
        getWeights(),
        getSlaWarnMinutes()
    ]);

    return scorecardFromConversations(conversations, weights, warnMinutes);
}

/** سكور الفترة الحالية + الاتجاه مقابل فترة سابقة مكافئة بالطول */
async function computeScorecardWithTrend(employeeId, period = 'month') {
    const { start, end, prevStart, prevEnd } = periodRange(period);

    const [current, previous] = await Promise.all([
        computeScorecard(employeeId, start, end),
        prevStart ? computeScorecard(employeeId, prevStart, prevEnd) : Promise.resolve(null)
    ]);

    const trend = (current.reliable && previous?.reliable) ? current.score - previous.score : null;

    return { ...current, trend, periodStart: start.toISOString(), periodEnd: end.toISOString() };
}

/**
 * سلسلة زمنية لسكور موظف عبر نوافذ شهرية متتالية (30 يوم لكل نقطة، للرسم البياني بكرت
 * الموظف). نوافذ شهرية لا أسبوعية عمداً: بيانات المنصة الحالية مستوردة دفعة وحدة بتاريخ
 * واحد تقريباً (مش استخدام يومي عضوي متدرّج)، فنافذة أسبوعية ضيقة كانت تطلع كلها فاضية.
 * كل نقطة سكور مستقل محسوب بنفس معادلة computeScorecard — null لو الشهر دون بيانات كافية.
 */
async function computeScoreHistory(employeeId, points = 6) {
    const now = new Date();
    const DAYS = 30;

    const windows = [];
    for (let i = points - 1; i >= 0; i--) {
        const end = new Date(now.getTime() - i * DAYS * 24 * 60 * 60 * 1000);
        const start = new Date(end.getTime() - DAYS * 24 * 60 * 60 * 1000);
        windows.push({ start, end });
    }

    // استعلام واحد يغطي كل النقاط الـ6 (بدل 6 استعلامات منفصلة لنفس الموظف)، وبعدين نوزّع
    // المحادثات بالذاكرة على نافذتها — نفس الأرقام بالضبط بس أسرع بكتير
    const rangeStart = windows[0].start;
    const [allConversations, weights, warnMinutes] = await Promise.all([
        fetchEmployeeConversations(employeeId, rangeStart, now),
        getWeights(),
        getSlaWarnMinutes()
    ]);

    return windows.map(({ start, end }) => {
        const bucket = allConversations.filter(c => {
            const createdAt = new Date(c.created_at).getTime();
            return createdAt >= start.getTime() && createdAt < end.getTime();
        });
        const sc = scorecardFromConversations(bucket, weights, warnMinutes);
        return {
            periodEnd: end.toISOString().slice(0, 10),
            score: sc.reliable ? sc.score : null,
            totalConversations: sc.totalConversations
        };
    });
}

/**
 * ملخّص حقائق لكامل الفريق: يجمع محادثات كل الموظفين الفعّالين بنداء واحد ويحسب أرقاماً
 * حقيقية مجمّعة (مش متوسط لمتوسطات الموظفين — فرق مهم لو أحد الموظفين حجم محادثاته أكبر بكتير).
 */
async function computeTeamSummary(period = 'month') {
    const employees = await getActiveEmployees();
    const employeeIds = employees.map(e => e.user_id);

    if (!employeeIds.length) {
        return { totalConversations: 0, employeeCount: 0, csat: null, agentRating: null, aiRating: null, avgResponseMinutes: null, slaCompliance: null, resolutionRate: null };
    }

    const { start, end } = periodRange(period);
    const [warnMinutes] = await Promise.all([getSlaWarnMinutes()]);

    let query = supabase
        .from('conversations')
        .select('id, status, agent_rating, ai_rating, metadata, conversation_messages(sender_type, sent_at)')
        .in('user_id', employeeIds)
        .gte('created_at', start.toISOString());
    if (end) query = query.lt('created_at', end.toISOString());

    const { data: conversations, error } = await query;
    if (error) throw error;

    const { total, csatAvg, agentRatingAvg, aiRatingAvg, avgResponseMinutes, slaCompliance, resolutionRate } = aggregateMetrics(conversations || [], warnMinutes);

    return {
        totalConversations: total,
        employeeCount: employees.length,
        csat: csatAvg,
        agentRating: agentRatingAvg,
        aiRating: aiRatingAvg,
        avgResponseMinutes,
        slaCompliance,
        resolutionRate
    };
}

/** الموظفون الفعّالون فقط (role=employee, status=active) */
async function getActiveEmployees() {
    const { data: employeeRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'employee');
    if (rolesError) throw rolesError;

    const employeeIds = (employeeRoles || []).map(r => r.user_id);
    if (!employeeIds.length) return [];

    const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, full_name, department')
        .in('user_id', employeeIds)
        .eq('status', 'active');
    if (profilesError) throw profilesError;

    return profiles || [];
}

async function listAllEmployeeScorecards(period = 'month') {
    const employees = await getActiveEmployees();

    const scorecards = await Promise.all(employees.map(async (emp) => {
        const scorecard = await computeScorecardWithTrend(emp.user_id, period);
        return {
            employeeId: emp.user_id,
            name: emp.full_name || 'موظف',
            department: emp.department || null,
            ...scorecard
        };
    }));

    return scorecards.sort((a, b) => {
        if (a.score === null && b.score === null) return 0;
        if (a.score === null) return 1;
        if (b.score === null) return -1;
        return b.score - a.score;
    });
}

module.exports = {
    computeScorecard,
    computeScorecardWithTrend,
    computeTeamSummary,
    computeScoreHistory,
    listAllEmployeeScorecards,
    getActiveEmployees,
    getSampleConversations,
    getWeights,
    invalidateWeightsCache,
    periodRange
};
