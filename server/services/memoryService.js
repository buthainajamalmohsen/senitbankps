const { supabase } = require('../config');

/** يجلب ذاكرة العميل برقمه (أو null). */
async function getMemory(customerPhone) {
    try {
        const { data } = await supabase
            .from('customer_memory')
            .select('*')
            .eq('customer_phone', customerPhone)
            .maybeSingle();
        return data || null;
    } catch (e) {
        console.warn('⚠️ [Memory] getMemory failed:', e.message);
        return null;
    }
}

/** يبني نصاً مختصراً عن العميل ليُحقن في برومبت البوت. */
function formatMemoryForPrompt(mem) {
    if (!mem) return '';
    const parts = [];
    if (mem.customer_name) parts.push(`الاسم: ${mem.customer_name}`);
    if (mem.summary) parts.push(`ملخص تعاملاته السابقة: ${mem.summary}`);
    if (mem.key_facts?.length) parts.push(`حقائق مهمة: ${mem.key_facts.join(' • ')}`);
    if (mem.last_category) parts.push(`آخر موضوع تواصل بخصوصه: ${mem.last_category}`);
    if (parts.length === 0) return '';
    return `معلومات نعرفها عن العميل من تعاملات سابقة:\n${parts.join('\n')}\n` +
        `استخدم هذه المعلومات فقط إذا كان سؤال العميل الحالي يتعلق بها مباشرة (مثلاً يسأل عن نفس الموضوع مجدداً). ` +
        `لا تُقحمها أو تذكرها في رد عن موضوع مختلف لم يسأل عنه العميل الآن (مثال: لا تذكر اسم فرع أو مدينة سابقة في إجابة عن تمويل أو خدمة أخرى ما لم يسأل عنها).`;
}

/**
 * يحدّث ذاكرة العميل بناءً على آخر رسائل المحادثة (يعمل في الخلفية، لا يؤخّر الرد).
 * يدمج الملخص القديم مع الجديد عبر الـ LLM، ويحدّث الحقائق والعدّاد.
 */
async function updateCustomerMemory(conversationId, customerPhone, lastCategory, lang) {
    try {
        const { data: recent } = await supabase
            .from('conversation_messages')
            .select('content, sender_type')
            .eq('conversation_id', conversationId)
            .order('sent_at', { ascending: false })
            .limit(8);

        if (!recent || recent.length === 0) return;
        const transcript = recent.reverse()
            .map(m => `${m.sender_type === 'customer' ? 'العميل' : 'البنك'}: ${m.content}`)
            .join('\n');

        const existing = await getMemory(customerPhone);

        // جلب اسم العميل من المحادثة إن لم يكن محفوظاً
        let customerName = existing?.customer_name || null;
        if (!customerName) {
            const { data: conv } = await supabase
                .from('conversations').select('customer_name').eq('id', conversationId).maybeSingle();
            if (conv?.customer_name && conv.customer_name !== 'WhatsApp User') customerName = conv.customer_name;
        }

        const { generateRawCompletion } = require('./aiService');
        const prompt = `أنت تبني ملفاً مختصراً لذاكرة عميل بنك لمساعدة خدمة العملاء مستقبلاً.

الملخص السابق عن العميل (إن وُجد):
"""
${existing?.summary || 'لا يوجد'}
"""

حقائق سابقة معروفة: ${existing?.key_facts?.length ? existing.key_facts.join(' • ') : 'لا يوجد'}

آخر رسائل المحادثة:
"""
${transcript}
"""

حدّث الملف بدمج القديم مع الجديد. اجعل الملخص قصيراً (سطر-سطرين) ويركّز على: ما الذي يهم العميل، أي مشاكل أو طلبات متكررة، وأي تفضيل.
أجب بـ JSON فقط: {"summary": "...", "key_facts": ["...", "..."]}`;

        let summary = existing?.summary || null;
        let keyFacts = existing?.key_facts || [];
        try {
            const content = await generateRawCompletion(prompt);
            const m = content.match(/\{[\s\S]*\}/);
            if (m) {
                const parsed = JSON.parse(m[0]);
                if (parsed.summary) summary = parsed.summary;
                if (Array.isArray(parsed.key_facts)) keyFacts = parsed.key_facts.slice(0, 6);
            }
        } catch (_) { /* نُبقي القديم عند فشل التلخيص */ }

        await supabase.from('customer_memory').upsert({
            customer_phone: customerPhone,
            customer_name: customerName,
            summary,
            key_facts: keyFacts,
            language: lang || existing?.language || 'ar',
            last_category: lastCategory || existing?.last_category || null,
            interaction_count: (existing?.interaction_count || 0) + 1,
            updated_at: new Date()
        }, { onConflict: 'customer_phone' });

        console.log(`🧠 [Memory] Updated profile for ${customerPhone}.`);
    } catch (e) {
        console.warn('⚠️ [Memory] updateCustomerMemory failed:', e.message);
    }
}

/**
 * يحدّد لغة الرد للعميل: يفضّل اللغة المحفوظة بذاكرته (متراكمة من رسائله النصية السابقة)
 * على كشفها من نص وسائط حالي (تفريغ OCR/صوت) — نص الإيصالات وشاشات الصراف غالباً يحوي
 * مصطلحات أو أكواد إنجليزية حتى لو كان العميل يكتب عربي فعلياً، فيضلّل الكشف اللحظي.
 */
async function resolveCustomerLang(customerPhone, fallbackText) {
    const { detectLang } = require('../utils/textUtils');
    const mem = await getMemory(customerPhone);
    return mem?.language || detectLang(fallbackText);
}

module.exports = { getMemory, formatMemoryForPrompt, updateCustomerMemory, resolveCustomerLang };
