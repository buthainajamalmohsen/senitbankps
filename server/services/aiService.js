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

// ── التصنيفات الجديدة ──
const APP_KEYWORDS = ['تطبيق', 'app', 'التطبيق', 'البرنامج', 'تطبيق البنك', 'موبايل', 'الجوال', 'لا يفتح', 'يتعطل', 'لا يشتغل', 'ما بتشغل'];
const TRANSFER_KEYWORDS = ['تحويل', 'تحويلات', 'حول', 'ما وصل', 'ما وصلت', 'تأخر التحويل', 'تأخير التحويل', 'تحويل متأخر'];
const BALANCE_KEYWORDS = ['رصيد', 'الرصيد', 'كشف حساب', 'رصيدي', 'حسابي', 'كم رصيدي', 'استعلام رصيد', 'رصيد حسابي'];
const PASSWORD_KEYWORDS = ['كلمة المرور', 'باسورد', 'password', 'نسيت كلمة', 'ما أتذكر كلمة', 'ريست', 'reset', 'تغيير الرقم السري', 'رقم سري'];
const CARD_KEYWORDS = ['بطاقة', 'كرت', 'فيزا', 'ماستركارد', 'البطاقة', 'كارت', 'الكرت', 'بطاقتي', 'سحب البطاقة', 'حجب البطاقة', 'كرت مسروق'];
const FEES_KEYWORDS = ['رسوم', 'عمولة', 'خصم', 'خصموا', 'خصم غير', 'رسوم غير متوقعة', 'استقطاع', 'قطعوا', 'اقتطعوا', 'رسوم مجهولة'];
const DATA_UPDATE_KEYWORDS = ['تحديث البيانات', 'تحديث المعلومات', 'تغيير الرقم', 'تغيير الجوال', 'تحديث رقم', 'تحديث العنوان', 'تعديل البيانات'];
const ATM_KEYWORDS = ['صراف', 'ATM', 'آلة صراف', 'الصراف', 'ماكينة', 'سحب نقدي', 'جهاز الصراف', 'ما اشتغل الصراف', 'بلع الكرت'];

/**
 * يحدد التصنيف بناءً على الكلمات المفتاحية قبل استدعاء الـ AI
 */
function detectCategoryLocally(lowerText) {
    if (lowerText.includes('احتيال') || lowerText.includes('سرقوني') || lowerText.includes('نصب')) return 'احتيال';
    if (APP_KEYWORDS.some(w => lowerText.includes(w))) return 'مشاكل التطبيق';
    if (TRANSFER_KEYWORDS.some(w => lowerText.includes(w))) return 'تأخر التحويلات';
    if (BALANCE_KEYWORDS.some(w => lowerText.includes(w))) return 'استفسارات الرصيد';
    if (PASSWORD_KEYWORDS.some(w => lowerText.includes(w))) return 'إعادة تعيين كلمة المرور';
    if (CARD_KEYWORDS.some(w => lowerText.includes(w))) return 'مشاكل البطاقة';
    if (FEES_KEYWORDS.some(w => lowerText.includes(w))) return 'رسوم غير متوقعة';
    if (DATA_UPDATE_KEYWORDS.some(w => lowerText.includes(w))) return 'تحديث البيانات';
    if (ATM_KEYWORDS.some(w => lowerText.includes(w))) return 'ATM';
    if (COMPANY_KEYWORDS.some(w => lowerText.includes(w))) return 'شركات';
    return null; // لم يُكتشف تصنيف محلياً
}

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

        // ── اكتشاف التصنيف محلياً أولاً (سريع بدون AI) ──
        const localCategory = detectCategoryLocally(lowerText);

        if (localCategory && localCategory !== 'شركات') {
            const sentiment = isFraud ? 'negative' : (isObviousNegative && !isObviousPositive) ? 'negative' : (isObviousPositive && !isObviousNegative) ? 'positive' : 'neutral';
            console.log(`✅ [Local Category] Detected: ${localCategory} | Sentiment: ${sentiment}`);

            await supabase.from('conversations').update({
                sentiment,
                category: localCategory,
                metadata: { is_company: isCompany, is_fraud: isFraud }
            }).eq('id', conversationId);

            if (isFraud) await sendNotification(conversationId, text, 'urgent', `🚨 بلاغ احتيال من ${customerPhone}`);
            else if (sentiment === 'negative') await sendNotification(conversationId, text, 'urgent');
            return { sentiment, category: localCategory };
        }

        // إيجابي واضح (شكر)
        if (isObviousPositive && !isObviousNegative) {
            const sentiment = 'positive';
            const category = isCompany ? 'شركات' : 'شكر وتقدير';

            await supabase.from('conversations').update({
                sentiment,
                category,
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
                const prompt = `أنت مساعد لتحليل رسائل عملاء البنك الإسلامي الفلسطيني.
حلل هذا النص: "${text}"
حدد:
1. المشاعر: "positive" أو "negative" أو "neutral"
2. التصنيف الأنسب من القائمة التالية فقط:
   "مشاكل التطبيق" | "تأخر التحويلات" | "استفسارات الرصيد" | "إعادة تعيين كلمة المرور" | "مشاكل البطاقة" | "رسوم غير متوقعة" | "تحديث البيانات" | "ATM" | "خدمات إلكترونية" | "طلبات" | "شكاوى" | "احتيال" | "شركات" | "استفسارات عامة"
3. هل المرسل شركة؟ true أو false

أجب بـ JSON فقط بدون أي نص آخر: {"sentiment": "...", "category": "...", "is_company": true|false}`;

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
                        category: result.category || 'استفسارات عامة',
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
        const fallbackCategory = localCategory || (isCompany ? 'شركات' : 'استفسارات عامة');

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
