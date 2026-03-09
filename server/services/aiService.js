const { openai, supabase } = require('../config');

const OBVIOUS_NEGATIVE_KEYWORDS = [
    'سيء', 'سئ', 'فاشل', 'زفت', 'خزي', 'تعيس', 'أسوأ', 'اسوأ', 'تعبت', 'ما زبطت',
    'مشكلة', 'شكوى', 'اشكي', 'بدي اشكي', 'عاطل', 'خربت', 'بديش', 'لا يعمل', 'بطيء', 'نصاب', 'حرامية', 'فاشلة',
    'سيئة', 'زبالة', 'خرا', 'بدي اقدم شكوى', 'مش شغال', 'علق', 'منيل', 'كذابين', 'ضحكتوا علينا',
    'تأخرتوا', 'تأخير', 'تأخرت', 'صار لي ساعة', 'لي ساعة بستنى', 'انتظر', 'انتظرت',
    'بطيئين', 'يلعن', 'حسبي الله', 'الله لا يوفقكم', 'نصابين', 'سرقتونا', 'سرقه', 'احتيال', 'سرقوني', 'ضحكوا علي'
];

const OBVIOUS_POSITIVE_KEYWORDS = [
    'شكرا', 'يسلمو', 'ممنون', 'رائع', 'ممتاز', 'جيد', 'تمام', 'ما قصرت', 'خدمة سريعة',
    'بطل', 'كفو', 'حبيبي', 'يا ورد', 'اشكرك', 'يسعدك', 'يعطيك العافية', 'الله يبارك',
    'ساعدتني', 'حليت المشكلة', 'منيح', 'كويس', 'فخم', 'من الاخر'
];

const COMPANY_KEYWORDS = ['شركة', 'مؤسسة', 'تجاري', 'مصنع', 'محل', 'معرض', 'بزنس'];

/**
 * إرسال إشعار لكل المستخدمين (الموظفين والإداريين) عند وصول رسالة سلبية أو هامة جداً
 */
async function sendNotification(conversationId, text, type = 'urgent', customTitle = null) {
    try {
        const { data: users } = await supabase.from('profiles').select('user_id');
        if (!users || users.length === 0) return;

        const { data: conv } = await supabase.from('conversations').select('customer_name, customer_phone').eq('id', conversationId).single();
        const customerName = conv?.customer_name || conv?.customer_phone || 'عميل';

        // نضع معرف المحادثة في العنوان بشكل ملحق لتمكين الواجهة من القراءة
        // التنسيق: [CID:xxxx] العنوان
        const titlePrefix = `[CID:${conversationId}] `;
        const finalTitle = titlePrefix + (customTitle || `⚠️ رسالة سلبية من ${customerName}`);

        const notifications = users.map(u => ({
            user_id: u.user_id,
            type: type,
            title: finalTitle,
            message: text.length > 80 ? text.substring(0, 80) + '...' : text,
            is_read: false
        }));

        await supabase.from('notifications').insert(notifications);
        console.log(`🔔 [Notification] Sent ${type} alert to ${users.length} users.`);
    } catch (err) {
        console.error('❌ [Notification Error]:', err.message);
    }
}

async function processMessageWithAI(conversationId, text, customerPhone) {
    try {
        if (!text) return { sentiment: 'neutral', category: 'غير ذلك' };

        console.log(`[AI] 🧠 Analyzing text: "${text}"`);

        const lowerText = text.toLowerCase();

        // فحص "الاحتيال"
        const isFraud = lowerText.includes('احتيال') || lowerText.includes('سرقوني') || lowerText.includes('نصب');

        // فحص "الشركات"
        const isCompany = COMPANY_KEYWORDS.some(word => lowerText.includes(word));

        // فحص السلبية والإيجابية
        const isObviousNegative = OBVIOUS_NEGATIVE_KEYWORDS.some(word => lowerText.includes(word));
        const isObviousPositive = OBVIOUS_POSITIVE_KEYWORDS.some(word => lowerText.includes(word));

        // Logic for balancing: If both exist, we let AI decide or use a priority.
        // Here, Fraud/Urgent Negative takes priority for safety, but we allow Positive to win otherwise.
        if (isFraud || (isObviousNegative && !isObviousPositive)) {
            const category = isFraud ? 'احتيال' : 'شكاوى';
            const sentiment = 'negative';

            console.log(`✅ [Local Analysis] Detected ${category}.`);
            await supabase.from('conversations').update({
                sentiment: sentiment,
                category: category,
                metadata: { is_company: isCompany, is_fraud: isFraud }
            }).eq('id', conversationId);

            await sendNotification(conversationId, text, 'urgent', isFraud ? `🚨 بلاغ احتيال من ${customerPhone}` : null);
            return { sentiment, category };
        } else if (isObviousPositive && !isObviousNegative) {
            const sentiment = 'positive';
            const category = isCompany ? 'شركات' : 'شكر وتقدير';

            await supabase.from('conversations').update({
                sentiment: sentiment,
                category: category,
                metadata: { is_company: isCompany, is_fraud: false }
            }).eq('id', conversationId);

            await sendNotification(conversationId, text, 'message', `💖 شكر من عميل: ${customerPhone}`);
            return { sentiment, category };
        }

        // محاولة الاستعانة بالذكاء الاصطناعي
        const models = [
            "google/gemini-2.0-flash-exp:free",
            "meta-llama/llama-3.3-70b-instruct:free"
        ];

        for (const model of models) {
            try {
                console.log(`[AI] 🤖 Trying model: ${model}`);
                const prompt = `حلل مشاعر العميل في البنك الإسلامي الفلسطيني من هذا النص: "${text}".
                هل هو "شركة"؟ هل هو "بلاغ احتيال"؟ 
                أجب بتنسيق JSON فقط: {"sentiment": "positive"|"negative"|"neutral", "category": "احتيال"|"شكاوى"|"شركات"|"ATM"|"خدمات إلكترونية"|"طلبات"|"غير ذلك", "is_company": true|false}`;

                const response = await openai.chat.completions.create({
                    model: model,
                    messages: [{ role: "user", content: prompt }]
                });

                const content = response.choices[0].message.content;
                const jsonMatch = content.match(/\{.*\}/s);
                if (jsonMatch) {
                    const result = JSON.parse(jsonMatch[0]);

                    await supabase.from('conversations').update({
                        sentiment: result.sentiment || 'neutral',
                        category: result.category || 'غير ذلك',
                        metadata: { is_company: result.is_company || isCompany, is_fraud: (result.category === 'احتيال' || isFraud) }
                    }).eq('id', conversationId);

                    if (result.sentiment === 'negative' || result.category === 'احتيال') {
                        await sendNotification(conversationId, text, 'urgent', result.category === 'احتيال' ? `🛑 بلاغ احتيال: ${text.substring(0, 20)}` : null);
                    } else if (result.is_company) {
                        await sendNotification(conversationId, text, 'message', `🏢 مراسلة من شركة: ${text.substring(0, 20)}`);
                    }

                    console.log(`✅ [AI Result - ${model}]:`, result);
                    return result;
                }
            } catch (err) {
                console.warn(`⚠️ Model ${model} failed: ${err.message}`);
                continue;
            }
        }

        const fallbackSentiment = isObviousNegative ? 'negative' : 'neutral';
        const fallbackCategory = isCompany ? 'شركات' : 'غير ذلك';

        await supabase.from('conversations').update({
            sentiment: fallbackSentiment,
            category: fallbackCategory,
            metadata: { is_company: isCompany, is_fraud: isFraud }
        }).eq('id', conversationId);

        return { sentiment: fallbackSentiment, category: fallbackCategory };

    } catch (error) {
        console.error('❌ AI Fatal Error:', error.message);
        return { sentiment: 'neutral', category: 'غير ذلك' };
    }
}

module.exports = { processMessageWithAI, evaluatePerformance: async () => ({}), generateSuggestedReplies: async () => ({ suggestions: [] }) };
