const express = require('express');
const router = express.Router();
const { handleEvaluation, handleSuggestReplies } = require('../controllers/whatsappController');
const { verifyWebhook, handleIncomingMessage, sendMessage, getMedia } = require('../controllers/metaWhatsappController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');
const { getGlobalStats, getPeriodicReports } = require('../controllers/AnalyticsController');
const { createReview, listReviews, updateReview } = require('../controllers/reviewController');
const { listAllEmployeeScorecards, computeScorecardWithTrend, computeTeamSummary, computeScoreHistory, getSampleConversations, getWeights, invalidateWeightsCache, periodRange } = require('../services/employeePerformanceService');
const { supabase } = require('../config');

const VALID_PERFORMANCE_PERIODS = ['week', 'month', 'quarter', 'all'];

/** المدير/الأدمن يقدر يشوف بيانات أي موظف، الموظف يشوف بيانات نفسه بس */
async function isSelfOrSupervisor(req, targetEmployeeId) {
    if (targetEmployeeId === req.user.id) return true;
    const { data: roleRow } = await supabase.from('user_roles').select('role').eq('user_id', req.user.id).maybeSingle();
    const role = roleRow?.role || 'employee';
    return role === 'manager' || role === 'admin';
}

// أوزان معادلة تقييم أداء الموظف (مدراء/آدمن فقط) — راجع employeePerformanceService.js
const WEIGHT_FIELDS = ['csat', 'agent_rating', 'ai_rating', 'sla_compliance', 'resolution_rate'];

router.get('/api/settings/employee-weights', requireAuth, requireRole('manager'), async (_req, res) => {
    try {
        res.json({ weights: await getWeights() });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

router.post('/api/settings/employee-weights', requireAuth, requireRole('manager'), async (req, res) => {
    try {
        const body = req.body || {};
        const values = WEIGHT_FIELDS.map(k => Number(body[k]));
        if (values.some(n => !Number.isFinite(n) || n < 0)) {
            return res.status(400).json({ error: 'كل الأوزان لازم تكون أرقام موجبة' });
        }
        const sum = values.reduce((a, b) => a + b, 0);
        if (Math.abs(sum - 1) > 0.02) {
            return res.status(400).json({ error: `مجموع الأوزان لازم يساوي 100% (الحالي: ${Math.round(sum * 100)}%)` });
        }
        const minConversations = Number(body.min_conversations);
        if (!Number.isInteger(minConversations) || minConversations < 1) {
            return res.status(400).json({ error: 'أدنى عدد محادثات لازم يكون رقم صحيح 1 فأكثر' });
        }

        const value = {
            csat: values[0], agent_rating: values[1], ai_rating: values[2],
            sla_compliance: values[3], resolution_rate: values[4],
            min_conversations: minConversations
        };

        const { data: existing } = await supabase.from('system_settings').select('key').eq('key', 'employee_evaluation_weights').maybeSingle();
        if (existing) {
            await supabase.from('system_settings').update({ value }).eq('key', 'employee_evaluation_weights');
        } else {
            await supabase.from('system_settings').insert({ key: 'employee_evaluation_weights', value, description: 'أوزان معادلة تقييم أداء الموظف' });
        }
        invalidateWeightsCache();
        res.json({ success: true, weights: value });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// Auto Reply Settings (managers and admins only)
router.get('/api/settings/auto-reply', requireAuth, requireRole('manager'), async (_req, res) => {
    try {
        const { data, error } = await supabase.from('system_settings').select('value').eq('key', 'auto_reply_settings').maybeSingle();
        if (error) throw error;
        res.json({ enabled: data?.value?.enabled || false });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

router.post('/api/settings/auto-reply', requireAuth, requireRole('manager'), async (req, res) => {
    try {
        const { enabled } = req.body;

        const { data: existing } = await supabase.from('system_settings').select('id').eq('key', 'auto_reply_settings').maybeSingle();

        let error;
        if (existing) {
            const result = await supabase.from('system_settings').update({ value: { enabled } }).eq('key', 'auto_reply_settings');
            error = result.error;
        } else {
            const result = await supabase.from('system_settings').insert({ key: 'auto_reply_settings', value: { enabled }, description: 'Auto Reply feature settings' });
            error = result.error;
        }

        if (error) throw error;
        res.json({ success: true, enabled });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// Meta WhatsApp Webhook
router.get('/webhook/whatsapp', verifyWebhook);
router.post('/webhook/whatsapp', handleIncomingMessage);

// Dashboard: Send WhatsApp message
router.post('/api/whatsapp/send', requireAuth, sendMessage);

// AI Evaluation endpoint (managers and admins only)
router.post('/api/evaluate-conversation', requireAuth, requireRole('manager'), handleEvaluation);

// AI Suggest Replies endpoint
router.post('/api/suggest-replies', requireAuth, handleSuggestReplies);

// إملاء صوتي للموظف: يستقبل التسجيل كـ binary خام ويرجّع نصه ليعدّله الموظف ويرسله.
// نستقبله خاماً (مش base64/JSON): الـ express.json العام يتجاهل أي Content-Type غير JSON،
// فنقرأه هنا بـ express.raw بحد أكبر (100kb الافتراضي لا يكفي لتسجيل صوتي).
router.post('/api/transcribe', requireAuth, express.raw({ type: () => true, limit: '15mb' }), async (req, res) => {
    try {
        const buffer = req.body;
        const mimeType = req.headers['content-type'] || 'audio/webm';
        if (!Buffer.isBuffer(buffer) || !buffer.length) {
            return res.status(400).json({ error: 'لا يوجد تسجيل صوتي' });
        }

        const { transcribeAudioWithGroq } = require('../services/mediaService');
        // gate:false — الموظف يراجع النص قبل الإرسال، فلا نحجب حتى التفريغ منخفض الثقة
        const text = await transcribeAudioWithGroq(buffer, mimeType, { gate: false });

        if (!text) return res.status(422).json({ error: 'ما قدرنا نفرّغ التسجيل — جرّب تسجّل بمكان أهدأ' });
        return res.json({ text });
    } catch (e) {
        console.error('❌ [Transcribe Error]:', e.message);
        return res.status(500).json({ error: 'خطأ في تفريغ الصوت' });
    }
});

// Media proxy (authenticated)
router.get('/api/media/:mediaId', requireAuth, getMedia);

// Global Analytics (managers and admins only)
router.get('/api/analytics', requireAuth, requireRole('manager'), getGlobalStats);
router.get('/api/analytics/reports', requireAuth, requireRole('manager'), getPeriodicReports);

// ════════════════════════════════════════════════════════════════
//  أداء الموظفين — معادلة موزونة حتمية (CSAT + تقييم مشرف + تقييم AI + SLA + نسبة حل)
//  مصدر الحقيقة الوحيد لأي رقم أداء يظهر بالداشبورد؛ راجع employeePerformanceService.js
// ════════════════════════════════════════════════════════════════

// لوحة أداء كل الموظفين (مدراء/آدمن فقط)
router.get('/api/employees/performance', requireAuth, requireRole('manager'), async (req, res) => {
    try {
        const period = VALID_PERFORMANCE_PERIODS.includes(req.query.period) ? req.query.period : 'month';
        const employees = await listAllEmployeeScorecards(period);
        res.json({ employees, period });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// حقائق مجمّعة لكامل الفريق (إجمالي محادثات، متوسط رضا عملاء حقيقي، وقت استجابة، نسبة حل) — مدراء/آدمن فقط
router.get('/api/employees/performance/summary', requireAuth, requireRole('manager'), async (req, res) => {
    try {
        const period = VALID_PERFORMANCE_PERIODS.includes(req.query.period) ? req.query.period : 'month';
        const summary = await computeTeamSummary(period);
        res.json({ summary, period });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// أداء موظف واحد — نفسه أو مدير/آدمن. يرجع السكور المحسوب + آخر محادثاته الحقيقية
// (بترانسكريبت كامل) لعرضها بالكرت — بدل نص/سكور وهمي.
router.get('/api/employees/:id/performance', requireAuth, async (req, res) => {
    try {
        if (!(await isSelfOrSupervisor(req, req.params.id))) {
            return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
        }
        const period = VALID_PERFORMANCE_PERIODS.includes(req.query.period) ? req.query.period : 'month';
        // periodStart مش محتاج ننتظر computeScorecardWithTrend حتى نعرفه — قيمة محسوبة فوراً،
        // فنشغّل استعلام السكور واستعلام عيّنة المحادثات بالتوازي بدل تسلسلي (كانوا يتضاعفوا بالوقت)
        const { start } = periodRange(period);
        const [scorecard, recentConversations] = await Promise.all([
            computeScorecardWithTrend(req.params.id, period),
            getSampleConversations(req.params.id, start)
        ]);

        res.json({ scorecard, period, recentConversations });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// سلسلة زمنية أسبوعية لسكور موظف (للرسم البياني بكرت الموظف) — نفسه أو مدير/آدمن
router.get('/api/employees/:id/performance/history', requireAuth, async (req, res) => {
    try {
        if (!(await isSelfOrSupervisor(req, req.params.id))) {
            return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
        }
        const points = Math.min(Math.max(parseInt(req.query.points, 10) || 6, 2), 12);
        const history = await computeScoreHistory(req.params.id, points);
        res.json({ history });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// مراجعات الأداء الرسمية الدورية (جدول evaluations)
router.post('/api/employees/:id/reviews', requireAuth, requireRole('manager'), createReview);
router.get('/api/employees/:id/reviews', requireAuth, async (req, res, next) => {
    if (!(await isSelfOrSupervisor(req, req.params.id))) {
        return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
    }
    next();
}, listReviews);
router.patch('/api/reviews/:reviewId', requireAuth, requireRole('manager'), updateReview);

// ── Close Period: save snapshot then archive all conversations ──
router.post('/api/close-period', requireAuth, requireRole('manager'), async (req, res) => {
    try {
        const { periodLabel } = req.body;
        if (!periodLabel) return res.status(400).json({ error: 'periodLabel is required' });

        // 1. جلب كل المحادثات النشطة (غير مؤرشفة)
        const { data: convs, error: convErr } = await supabase
            .from('conversations')
            .select('id, sentiment, category, status, overall_score, created_at')
            .neq('status', 'archived');

        if (convErr) throw convErr;

        const ids = (convs || []).map(c => c.id);
        const total = ids.length;

        if (total === 0) return res.status(400).json({ error: 'لا توجد محادثات نشطة لإغلاق الدورة' });

        // 2. جلب عدد الرسائل
        const { count: msgCount } = await supabase
            .from('conversation_messages')
            .select('*', { count: 'exact', head: true })
            .in('conversation_id', ids);

        // 3. حساب الإحصائيات
        const positive = convs.filter(c => c.sentiment === 'positive').length;
        const neutral  = convs.filter(c => c.sentiment === 'neutral').length;
        const negative = convs.filter(c => c.sentiment === 'negative').length;
        const critical = convs.filter(c => c.sentiment === 'negative' || c.category === 'احتيال').length;
        const resolved = convs.filter(c => c.status === 'resolved').length;

        const scores = convs.filter(c => c.overall_score).map(c => c.overall_score);
        const avgSatisfaction = scores.length > 0
            ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)
            : 0;

        // أكثر فئة تكراراً
        const catCount = {};
        convs.forEach(c => { if (c.category) catCount[c.category] = (catCount[c.category] || 0) + 1; });
        const topCategory = Object.keys(catCount).sort((a, b) => catCount[b] - catCount[a])[0] || null;

        const periodStart = convs.reduce((min, c) => c.created_at < min ? c.created_at : min, convs[0].created_at);
        const periodEnd   = new Date().toISOString();

        // 4. حفظ الـ snapshot
        const { error: snapErr } = await supabase.from('analytics_snapshots').insert({
            period_label: periodLabel,
            period_start: periodStart,
            period_end:   periodEnd,
            total_conversations: total,
            total_messages:      msgCount || 0,
            positive_count:      positive,
            neutral_count:       neutral,
            negative_count:      negative,
            critical_count:      critical,
            resolved_count:      resolved,
            avg_satisfaction:    avgSatisfaction,
            top_category:        topCategory
        });
        if (snapErr) throw snapErr;

        // 5. أرشفة المحادثات (مش حذف)
        const { error: archErr } = await supabase
            .from('conversations')
            .update({ status: 'archived' })
            .in('id', ids);
        if (archErr) throw archErr;

        res.json({
            success: true,
            archived: total,
            snapshot: { total, positive, neutral, negative, critical, resolved, avgSatisfaction, topCategory }
        });
    } catch (error) {
        console.error('[Close Period Error]:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// ── Get all snapshots ──
router.get('/api/snapshots', requireAuth, requireRole('manager'), async (_req, res) => {
    try {
        const { data, error } = await supabase
            .from('analytics_snapshots')
            .select('*')
            .order('created_at', { ascending: false });
        if (error) throw error;
        res.json({ snapshots: data || [] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ════════════════════════════════════════════════════════════════
//  الشات بوت المعرفي
// ════════════════════════════════════════════════════════════════

// تشغيل/إيقاف البوت لمحادثة معيّنة (أي موظف مسجّل)
router.post('/api/conversations/:id/bot', requireAuth, async (req, res) => {
    try {
        const { enabled } = req.body;
        const update = { bot_enabled: !!enabled };
        // عند إعادة التشغيل اليدوي نُلغي علامة التصعيد
        if (enabled) update.bot_escalated = false;

        const { error } = await supabase.from('conversations').update(update).eq('id', req.params.id);
        if (error) throw error;
        res.json({ success: true, bot_enabled: !!enabled });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// إرسال استبيان رضا العميل (CSAT) بعد حل المحادثة
router.post('/api/conversations/:id/csat-request', requireAuth, async (req, res) => {
    try {
        const { requestCsat } = require('../services/csatService');
        const result = await requestCsat(req.params.id);
        res.json({ success: true, ...result });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// إغلاق المحادثة يدوياً من الداشبورد: نقطة إغلاق مركزية واحدة (بدل تعديل status مباشرة من
// الواجهة) حتى يتولّد تقييم الـAI تلقائياً بنفس لحظة الإغلاق مهما كان مصدره.
router.post('/api/conversations/:id/resolve', requireAuth, async (req, res) => {
    try {
        const { resolveConversation } = require('../services/ratingService');
        const result = await resolveConversation(req.params.id);
        res.json(result);
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// تقييم الموظف/المشرف لمحادثة مغلقة — خانة واحدة مشتركة، يقدر يملأها/يعدّلها الموظف
// المسؤول عن المحادثة (conversations.user_id) أو أي حد رتبته manager/admin.
router.post('/api/conversations/:id/agent-rating', requireAuth, async (req, res) => {
    try {
        const conversationId = req.params.id;
        const { score, comment } = req.body;

        const [{ data: conv }, { data: roleRow }] = await Promise.all([
            supabase.from('conversations').select('id, user_id, status').eq('id', conversationId).maybeSingle(),
            supabase.from('user_roles').select('role').eq('user_id', req.user.id).maybeSingle()
        ]);

        if (!conv) return res.status(404).json({ error: 'Conversation not found' });
        if (conv.status !== 'resolved') {
            return res.status(400).json({ error: 'لا يمكن تقييم محادثة لسا مفتوحة' });
        }

        const role = roleRow?.role || 'employee';
        const isAssignedAgent = conv.user_id === req.user.id;
        const isSupervisor = role === 'manager' || role === 'admin';
        if (!isAssignedAgent && !isSupervisor) {
            return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
        }

        const { submitAgentRating } = require('../services/ratingService');
        const result = await submitAgentRating(conversationId, { score, comment, userId: req.user.id });
        res.json(result);
    } catch (error) { res.status(400).json({ error: error.message }); }
});

// تقييم الموظف لرد البوت (👍/👎) — يُخزَّن في metadata المحادثة لتحسين قاعدة المعرفة
router.post('/api/messages/:messageId/bot-feedback', requireAuth, async (req, res) => {
    try {
        const { conversationId, vote } = req.body;
        if (!conversationId || !['up', 'down'].includes(vote)) {
            return res.status(400).json({ error: 'conversationId and vote (up|down) are required' });
        }

        const { data: conv, error: convErr } = await supabase
            .from('conversations')
            .select('metadata')
            .eq('id', conversationId)
            .single();
        if (convErr || !conv) return res.status(404).json({ error: 'Conversation not found' });

        const meta = conv.metadata || {};
        const feedback = meta.bot_feedback || {};
        feedback[req.params.messageId] = {
            vote,
            by: req.user?.id || null,
            at: new Date().toISOString()
        };

        const { error } = await supabase
            .from('conversations')
            .update({ metadata: { ...meta, bot_feedback: feedback } })
            .eq('id', conversationId);
        if (error) throw error;

        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// ── قوالب الردود الجاهزة (Canned Responses) ──
// قوالب افتراضية تُعرض حتى يحفظ المدير قوالبه الخاصة
const DEFAULT_CANNED_RESPONSES = [
    { id: 'welcome',  title: 'ترحيب',            text: 'أهلاً وسهلاً {اسم_العميل} 🌟 كيف بقدر أخدمك اليوم؟' },
    { id: 'checking', title: 'جاري التحقق',      text: 'شكراً لتواصلك {اسم_العميل} 🙏 عم أتحقق من طلبك حالياً، لحظات من فضلك.' },
    { id: 'resolved', title: 'تم الحل',           text: 'تم حل طلبك بنجاح ✅ إذا احتجت أي شي ثاني نحن بالخدمة دائماً.' },
    { id: 'apology',  title: 'اعتذار عن تأخير',   text: 'نعتذر عن التأخير في الرد {اسم_العميل} 🙏 طلبك قيد المعالجة وسنوافيك بالنتيجة بأقرب وقت.' },
    { id: 'branch',   title: 'مراجعة الفرع',      text: 'لإتمام هذا الطلب يلزم زيارة أقرب فرع مع إبراز الهوية الشخصية. أوقات الدوام: الأحد–الخميس 8:30–14:30.' },
];

router.get('/api/canned-responses', requireAuth, async (_req, res) => {
    try {
        const { data, error } = await supabase.from('system_settings').select('value').eq('key', 'canned_responses').maybeSingle();
        if (error) throw error;
        const list = Array.isArray(data?.value?.templates) ? data.value.templates : null;
        res.json({ templates: list && list.length ? list : DEFAULT_CANNED_RESPONSES, isDefault: !list?.length });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

router.post('/api/canned-responses', requireAuth, requireRole('manager'), async (req, res) => {
    try {
        const { templates } = req.body;
        if (!Array.isArray(templates)) return res.status(400).json({ error: 'templates array is required' });

        // تحقق بسيط من الشكل + حدود منطقية
        const clean = templates
            .filter(t => t && typeof t.title === 'string' && typeof t.text === 'string' && t.title.trim() && t.text.trim())
            .slice(0, 50)
            .map((t, i) => ({
                id: typeof t.id === 'string' && t.id ? t.id : `tpl_${Date.now()}_${i}`,
                title: t.title.trim().slice(0, 60),
                text: t.text.trim().slice(0, 1000),
            }));

        const { data: existing } = await supabase.from('system_settings').select('id').eq('key', 'canned_responses').maybeSingle();

        let error;
        if (existing) {
            const result = await supabase.from('system_settings').update({ value: { templates: clean } }).eq('key', 'canned_responses');
            error = result.error;
        } else {
            const result = await supabase.from('system_settings').insert({ key: 'canned_responses', value: { templates: clean }, description: 'Canned reply templates for agents' });
            error = result.error;
        }
        if (error) throw error;

        res.json({ success: true, templates: clean });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// قراءة قاعدة المعرفة
router.get('/api/knowledge', requireAuth, async (_req, res) => {
    try {
        const { data, error } = await supabase
            .from('knowledge_base')
            .select('*')
            .order('created_at', { ascending: false });
        if (error) throw error;
        res.json({ entries: data || [] });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// إضافة مدخل لقاعدة المعرفة (مدراء وآدمن فقط)
router.post('/api/knowledge', requireAuth, requireRole('manager'), async (req, res) => {
    try {
        const { title, answer, category, keywords, is_active } = req.body;
        if (!title || !answer) return res.status(400).json({ error: 'title and answer are required' });

        // embedding للبحث الدلالي (يكمل بدونه إذا تعطّل سيرفر Python)
        const { embedOne, toVectorLiteral } = require('../services/embeddingService');
        const vec = await embedOne(`${title}\n${answer}`);

        const { data, error } = await supabase.from('knowledge_base')
            .insert({
                title, answer, category, keywords: keywords || [], is_active: is_active !== false,
                embedding: vec ? toVectorLiteral(vec) : null
            })
            .select().single();
        if (error) throw error;
        res.json({ success: true, entry: data });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// تعديل مدخل (مدراء وآدمن فقط)
router.put('/api/knowledge/:id', requireAuth, requireRole('manager'), async (req, res) => {
    try {
        const { title, answer, category, keywords, is_active } = req.body;

        const { embedOne, toVectorLiteral } = require('../services/embeddingService');
        const vec = await embedOne(`${title}\n${answer}`);
        const update = { title, answer, category, keywords, is_active, updated_at: new Date() };
        if (vec) update.embedding = toVectorLiteral(vec);

        const { error } = await supabase.from('knowledge_base').update(update).eq('id', req.params.id);
        if (error) throw error;
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// حذف مدخل (مدراء وآدمن فقط)
router.delete('/api/knowledge/:id', requireAuth, requireRole('manager'), async (req, res) => {
    try {
        const { error } = await supabase.from('knowledge_base').delete().eq('id', req.params.id);
        if (error) throw error;
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// الإعداد العام للبوت (تشغيل تلقائي على المحادثات الجديدة)
router.get('/api/settings/bot', requireAuth, async (_req, res) => {
    try {
        const { data } = await supabase.from('system_settings').select('value').eq('key', 'bot_settings').maybeSingle();
        res.json({ enabled: data?.value?.enabled ?? false });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

router.post('/api/settings/bot', requireAuth, requireRole('manager'), async (req, res) => {
    try {
        const { enabled } = req.body;
        const { data: existing } = await supabase.from('system_settings').select('value').eq('key', 'bot_settings').maybeSingle();
        const value = { ...(existing?.value || {}), enabled: !!enabled };

        if (existing) {
            await supabase.from('system_settings').update({ value }).eq('key', 'bot_settings');
        } else {
            await supabase.from('system_settings').insert({ key: 'bot_settings', value, description: 'إعدادات الشات بوت المعرفي' });
        }
        res.json({ success: true, enabled: !!enabled });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// مزامنة محتوى موقع البنك إلى قاعدة المعرفة (مدراء وآدمن فقط)
router.post('/api/knowledge/sync-website', requireAuth, requireRole('manager'), async (_req, res) => {
    try {
        const { ingestBankWebsite } = require('../services/webIngestService');
        const result = await ingestBankWebsite();
        res.json({ success: true, ...result });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// إضافة رابط خارجي (مكمّل لموقع البنك) وسحب محتواه إلى قاعدة المعرفة تلقائياً (مدراء وآدمن فقط)
router.post('/api/knowledge/ingest-link', requireAuth, requireRole('manager'), async (req, res) => {
    try {
        const { url, category } = req.body;
        if (!url || typeof url !== 'string') return res.status(400).json({ error: 'url is required' });

        let parsed;
        try { parsed = new URL(url); } catch { return res.status(400).json({ error: 'invalid url' }); }
        if (!/^https?:$/.test(parsed.protocol)) return res.status(400).json({ error: 'only http/https urls are supported' });

        const { ingestUrl } = require('../services/webIngestService');
        const result = await ingestUrl(url, category, 'external');
        if (result.status === 'empty') return res.status(422).json({ error: 'no usable content found on this link', ...result });
        res.json({ success: true, ...result });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// ════════════════════════════════════════════════════════════════
//  إدارة المستخدمين — نظام الموافقة على التسجيل
// ════════════════════════════════════════════════════════════════

// إشعار المسؤول بتسجيل جديد (بدون auth — rate limited بشدة في index.js)
router.post('/api/admin/notify-registration', async (req, res) => {
    try {
        const { name, email } = req.body;
        if (!name || !email) return res.status(400).json({ error: 'name and email required' });

        // التحقق من النطاق (طبقة أمان إضافية على الـ frontend)
        if (!email.toLowerCase().endsWith('@pib.ps')) {
            return res.status(400).json({ error: 'Invalid email domain' });
        }

        const adminPhone = process.env.ADMIN_WHATSAPP_NUMBER;
        if (adminPhone) {
            const axios = require('axios');
            const token   = process.env.WHATSAPP_ACCESS_TOKEN;
            const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
            if (token && phoneId) {
                const msg = `📋 *طلب تسجيل جديد — SentiBank*\n\n👤 الاسم: ${name}\n📧 الإيميل: ${email}\n\nافتح لوحة التحكم ← فريق العمل ← طلبات التسجيل للموافقة وتحديد الدور.`;
                await axios.post(
                    `https://graph.facebook.com/v19.0/${phoneId}/messages`,
                    { messaging_product: 'whatsapp', to: adminPhone, type: 'text', text: { body: msg } },
                    { headers: { Authorization: `Bearer ${token}` }, timeout: 8000 }
                ).catch(e => console.warn('[Admin WA Notify]:', e.message));
            }
        }

        // إشعار داخل لوحة التحكم (جرس الإشعارات) لكل الأدمنز — الموافقة صلاحية أدمن فقط
        // (راجع TeamManagement.tsx: تبويب "طلبات التسجيل" ظاهر لدور admin فقط)
        try {
            const { data: admins } = await supabase.from('user_roles').select('user_id').eq('role', 'admin');
            if (admins?.length) {
                const rows = admins.map(a => ({
                    user_id: a.user_id,
                    type: 'urgent',
                    title: 'طلب تسجيل جديد بانتظار الموافقة',
                    message: `${name} (${email})`,
                    is_read: false,
                    action_tab: 'team'
                }));
                await supabase.from('notifications').insert(rows);
            }
        } catch (e) { console.warn('[Admin Notify Bell]:', e.message); }

        res.json({ success: true });
    } catch (err) {
        console.error('[Notify Registration]:', err.message);
        res.json({ success: true }); // لا نفشّل التسجيل إذا الإشعار تعطّل
    }
});

// قائمة المستخدمين المنتظرين الموافقة (admin only)
router.get('/api/admin/pending-users', requireAuth, requireRole('admin'), async (_req, res) => {
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('id, user_id, full_name, email, department, created_at')
            .eq('status', 'pending')
            .order('created_at', { ascending: true });
        if (error) throw error;
        res.json({ users: data || [] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// موافقة أو رفض مستخدم + تحديد الدور (admin only)
router.put('/api/admin/users/:userId/status', requireAuth, requireRole('admin'), async (req, res) => {
    try {
        const { userId } = req.params;
        const { status, role, rejectionReason } = req.body;

        if (!['active', 'rejected'].includes(status)) {
            return res.status(400).json({ error: 'status must be active or rejected' });
        }

        const update = { status };
        if (status === 'rejected' && rejectionReason) update.rejection_reason = rejectionReason;

        const { error: profileError } = await supabase
            .from('profiles')
            .update(update)
            .eq('user_id', userId);
        if (profileError) throw profileError;

        if (status === 'active' && role) {
            await supabase.from('user_roles').delete().eq('user_id', userId);
            const { error: roleError } = await supabase
                .from('user_roles')
                .insert({ user_id: userId, role });
            if (roleError) throw roleError;
        }

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Basic health check
// ── الملخص اليومي الذكي ──
router.get('/api/daily-summary', requireAuth, requireRole('manager'), async (_req, res) => {
    try {
        const { getLatestSummary } = require('../services/dailySummaryService');
        res.json({ summary: await getLatestSummary() });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// ── نتائج التقييم الشامل على المجموعة الذهبية (يكتبها run_evaluation.cjs) ──
router.get('/api/model-metrics', requireAuth, async (_req, res) => {
    try {
        const { supabase } = require('../config');
        const { data, error } = await supabase
            .from('system_settings')
            .select('value')
            .eq('key', 'model_eval_results')
            .maybeSingle();
        if (error) throw error;
        res.json({ evaluation: data?.value || null });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// توليد فوري عند الطلب: يلخّص اليوم الحالي حتى اللحظة (توليدة منتصف الليل المجدولة تلخّص اليوم المنتهي)
router.post('/api/daily-summary/generate', requireAuth, requireRole('manager'), async (_req, res) => {
    try {
        const { generateDailySummary } = require('../services/dailySummaryService');
        const summary = await generateDailySummary({ notifyAdmin: false, forToday: true });
        res.json({ summary });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// فحص صحة حقيقي: حالة تهيئة كل خدمة + زمن استجابة قاعدة البيانات الفعلي
router.get('/health', async (_req, res) => {
    let dbOk = false;
    let dbLatencyMs = null;
    try {
        const { supabase } = require('../config');
        const t0 = Date.now();
        const { error } = await supabase.from('conversations').select('id', { count: 'exact', head: true }).limit(1);
        dbLatencyMs = Date.now() - t0;
        dbOk = !error;
    } catch { /* dbOk يبقى false */ }

    const services = {
        ai: Boolean(process.env.OPENROUTER_API_KEY || process.env.GROQ_API_KEY),
        whatsapp: Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
        database: dbOk,
    };

    res.json({
        status: dbOk ? 'healthy' : 'degraded',
        services,
        dbLatencyMs,
    });
});

module.exports = router;
