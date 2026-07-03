const axios = require('axios');
const { supabase } = require('../config');

/**
 * الملخص اليومي الذكي.
 * يجمع إحصاءات أمس (محادثات، مشاعر، تصنيفات، CSAT)، يولّد سرداً عربياً قصيراً
 * بالذكاء الاصطناعي مع توصية واحدة، يحفظه في system_settings،
 * ويرسله واتساب لرقم المسؤول (ADMIN_WHATSAPP_NUMBER) إن وُجد.
 */

function dayRange(offsetDays = 1) {
    const end = new Date();
    end.setHours(0, 0, 0, 0);
    const start = new Date(end);
    start.setDate(start.getDate() - offsetDays);
    return { start, end, dateKey: start.toISOString().split('T')[0] };
}

async function collectStats() {
    const { start, end, dateKey } = dayRange(1);

    const { data: convs, error } = await supabase
        .from('conversations')
        .select('sentiment, category, status, metadata, customer_name')
        .gte('created_at', start.toISOString())
        .lt('created_at', end.toISOString());

    if (error) throw error;
    const list = convs || [];

    const total = list.length;
    const bySentiment = { negative: 0, positive: 0, neutral: 0 };
    const byCategory = {};
    const csat = [];

    for (const c of list) {
        const s = (c.sentiment || 'neutral').toLowerCase();
        if (bySentiment[s] !== undefined) bySentiment[s]++;
        if (c.category) byCategory[c.category] = (byCategory[c.category] || 0) + 1;
        const score = c.metadata?.csat_score;
        if (typeof score === 'number') csat.push(score);
    }

    const topCategories = Object.entries(byCategory)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name, count]) => ({ name, count }));

    return {
        date: dateKey,
        total_conversations: total,
        negative_count: bySentiment.negative,
        positive_count: bySentiment.positive,
        neutral_count: bySentiment.neutral,
        resolved_count: list.filter(c => c.status === 'resolved').length,
        negative_rate: total > 0 ? Number(((bySentiment.negative / total) * 100).toFixed(1)) : 0,
        top_categories: topCategories,
        csat_avg: csat.length ? Number((csat.reduce((a, b) => a + b, 0) / csat.length).toFixed(1)) : null,
        csat_count: csat.length,
    };
}

async function buildNarrative(stats) {
    // بلا محادثات → سرد ثابت بلا استدعاء AI
    if (stats.total_conversations === 0) {
        return 'لم تصل أي محادثات جديدة أمس. النظام يعمل بشكل طبيعي.';
    }

    const catsLine = stats.top_categories.map(c => `${c.name} (${c.count})`).join('، ') || 'لا يوجد';
    const prompt = `أنت محلل بيانات في البنك الإسلامي الفلسطيني. اكتب ملخصاً يومياً موجزاً لمدير خدمة العملاء بالعربية الفصحى البسيطة.

بيانات أمس (${stats.date}) — المصدر الوحيد المسموح، ممنوع اختراع أي رقم:
- إجمالي المحادثات: ${stats.total_conversations}
- سلبية: ${stats.negative_count} (${stats.negative_rate}%) | إيجابية: ${stats.positive_count} | محايدة: ${stats.neutral_count}
- تم حلها: ${stats.resolved_count}
- أكثر التصنيفات: ${catsLine}
${stats.csat_avg !== null ? `- متوسط تقييم العملاء: ${stats.csat_avg}/5 من ${stats.csat_count} تقييم` : '- لا توجد تقييمات عملاء أمس'}

المطلوب بالضبط:
- 3 إلى 4 جمل قصيرة تلخّص الوضع وأبرز ملاحظة.
- ثم سطر أخير يبدأ بـ«التوصية:» يقترح إجراءً عملياً واحداً مبنياً على الأرقام أعلاه.
- نص عادي فقط: بلا عناوين، بلا رموز تنسيق، بلا تحية.`;

    try {
        const aiService = require('./aiService');
        const raw = (await aiService.generateRawCompletion(prompt) || '').trim();
        if (raw && raw.length > 20) {
            // إزالة رموز التنسيق إن تسرّبت من النموذج
            return raw.replace(/[*#`~|_]{1,}/g, ' ').replace(/[ \t]{2,}/g, ' ').trim();
        }
    } catch (e) {
        console.warn('⚠️ [Daily Summary] AI narrative failed:', e.message);
    }

    // Fallback رقمي بلا AI
    return `استقبل الفريق ${stats.total_conversations} محادثة أمس، منها ${stats.negative_count} سلبية (${stats.negative_rate}%). ` +
        `تم حل ${stats.resolved_count} محادثة. أكثر التصنيفات: ${catsLine}.` +
        (stats.csat_avg !== null ? ` متوسط تقييم العملاء ${stats.csat_avg}/5.` : '');
}

/** إرسال واتساب مباشر للمسؤول بلا حفظ في أي محادثة */
async function sendToAdmin(text) {
    const adminPhone = process.env.ADMIN_WHATSAPP_NUMBER;
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (!adminPhone || !token || !phoneId) return false;

    try {
        await axios.post(
            `https://graph.facebook.com/v18.0/${phoneId}/messages`,
            { messaging_product: 'whatsapp', to: adminPhone, type: 'text', text: { body: text } },
            { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
        );
        return true;
    } catch (e) {
        console.warn('⚠️ [Daily Summary] WhatsApp send failed:', e.response?.data?.error?.message || e.message);
        return false;
    }
}

async function generateDailySummary({ notifyAdmin = true } = {}) {
    const stats = await collectStats();
    const narrative = await buildNarrative(stats);

    const summary = { ...stats, narrative, generated_at: new Date().toISOString() };

    await supabase.from('system_settings').upsert({
        key: `daily_summary_${stats.date}`,
        value: summary,
        description: 'Daily AI summary generated at midnight'
    }, { onConflict: 'key' });

    if (notifyAdmin && stats.total_conversations > 0) {
        await sendToAdmin(`📊 ملخص SentiBank اليومي — ${stats.date}\n\n${narrative}`);
    }

    console.log(`📊 [Daily Summary] Generated for ${stats.date}: ${stats.total_conversations} conversations.`);
    return summary;
}

/** آخر ملخص محفوظ (للوحة التحكم) */
async function getLatestSummary() {
    const { data, error } = await supabase
        .from('system_settings')
        .select('key, value')
        .like('key', 'daily_summary_%')
        .order('key', { ascending: false })
        .limit(1)
        .maybeSingle();

    if (error) throw error;
    return data?.value || null;
}

module.exports = { generateDailySummary, getLatestSummary };
