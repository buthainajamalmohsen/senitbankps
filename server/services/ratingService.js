const { supabase } = require('../config');
const { generateRawCompletion } = require('./aiService');

/**
 * تقييم المحادثة من 3 أطراف بعد إغلاقها (status='resolved'):
 *  - العميل (CSAT): موجود مسبقاً بـ conversations.metadata.csat_score — راجع csatService.
 *  - الموظف/المشرف: خانة واحدة مشتركة (agent_rating + agent_rating_comment) يقدر أي منهما
 *    يملأها أو يعدّلها — تظهر بالواجهة فقط بعد إغلاق المحادثة فعلياً.
 *  - الـAI: يتولّد تلقائياً لحظة إغلاق المحادثة (نفس لحظة agent/customer rating تصير متاحة).
 */

/**
 * يبني تقييم AI لجودة محادثة واحدة (1-5 + سبب مختصر) من كامل نص المحادثة،
 * ويخزّنه مباشرة على الصف. يُستدعى تلقائياً عند إغلاق المحادثة (resolveConversation).
 * لا يرمي استثناء للخارج — فشل تقييم الـAI لا يجوز يوقف إغلاق المحادثة نفسه.
 */
async function evaluateConversationWithAI(conversationId) {
    try {
        const { data: messages } = await supabase
            .from('conversation_messages')
            .select('content, sender_type, sender_name')
            .eq('conversation_id', conversationId)
            .order('sent_at', { ascending: true });

        if (!messages || messages.length === 0) return null;

        const transcript = messages
            .map(m => `${m.sender_type === 'customer' ? 'العميل' : (m.sender_name || 'البنك')}: ${m.content}`)
            .join('\n');

        const prompt = `أنت مقيّم جودة خدمة عملاء في بنك. اقرأ المحادثة التالية بين عميل وموظف/مساعد آلي، وقيّم جودة التعامل معها من ناحية: دقة الإجابة، سرعة حل المشكلة، وأسلوب التعامل.

المحادثة:
"""
${transcript}
"""

أعطِ تقييماً من 1 إلى 5 (1 = تعامل سيئ، 5 = تعامل ممتاز) وسبباً مختصراً بجملة واحدة.
أجب بصيغة JSON فقط بدون أي نص إضافي: {"rating": 4, "reason": "..."}`;

        const raw = await generateRawCompletion(prompt);
        const jsonMatch = (raw || '').match(/\{[\s\S]*\}/);
        if (!jsonMatch) return null;

        const parsed = JSON.parse(jsonMatch[0]);
        let rating = Math.round(Number(parsed.rating));
        if (!Number.isFinite(rating)) return null;
        rating = Math.min(5, Math.max(1, rating));
        const reason = (parsed.reason || '').toString().slice(0, 500);

        await supabase.from('conversations').update({
            ai_rating: rating,
            ai_rating_reason: reason,
            ai_rated_at: new Date().toISOString()
        }).eq('id', conversationId);

        console.log(`🤖 [Rating] AI rated conversation ${conversationId}: ${rating}/5.`);
        return { rating, reason };
    } catch (e) {
        console.error('❌ [Rating] AI evaluation failed:', e.message);
        return null;
    }
}

/**
 * نقطة الإغلاق المركزية للمحادثة: يضبط status='resolved' ويولّد تقييم الـAI بالتوازي.
 * كل مسارات إغلاق المحادثة (تقييم عميل CSAT، انتهاء صلاحية الاستبيان بلا رد، إغلاق يدوي
 * من الموظف بالداشبورد) لازم تمرّ من هون حتى خانة تقييم الموظف/المشرف وتقييم الـAI
 * يظهروا بلحظة واحدة متسقة، بدل ما يتفرقوا حسب أي مسار أقفل المحادثة.
 */
async function resolveConversation(conversationId, extraUpdate = {}) {
    const { error } = await supabase
        .from('conversations')
        .update({ status: 'resolved', ...extraUpdate })
        .eq('id', conversationId);
    if (error) throw error;

    // تقييم الـAI بالخلفية — ما نأخّر تأكيد الإغلاق لحين ما يخلص استدعاء الـLLM
    evaluateConversationWithAI(conversationId).catch(() => {});

    return { success: true };
}

/**
 * يحفظ تقييم الموظف/المشرف لمحادثة مغلقة (خانة واحدة مشتركة، آخر من يحفظ يستبدل السابق).
 */
async function submitAgentRating(conversationId, { score, comment, userId }) {
    const rating = Math.round(Number(score));
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
        throw new Error('score يجب أن يكون رقماً من 1 إلى 5');
    }

    const { error } = await supabase.from('conversations').update({
        agent_rating: rating,
        agent_rating_comment: (comment || '').toString().slice(0, 1000) || null,
        agent_rated_by: userId || null,
        agent_rated_at: new Date().toISOString()
    }).eq('id', conversationId);

    if (error) throw error;
    return { success: true, rating };
}

module.exports = { resolveConversation, evaluateConversationWithAI, submitAgentRating };
