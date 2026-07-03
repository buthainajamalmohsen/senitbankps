const { supabase } = require('../config');

// نعيد استخدام طبقة مزوّدات الـ AI الموجودة (Groq ثم OpenRouter مع fallback)
// callOpenAIWithFallback غير مُصدّرة، فنستدعي توليد الردود عبر دالة مساعدة محلية مطابقة بالأسلوب.
const aiService = require('./aiService');

const BOT_SENDER_NAME = '🤖 المساعد الآلي';

// رسائل البوت الثابتة بالعربية والإنجليزية (يُختار حسب لغة العميل)
const MSG = {
    greeting: {
        ar: name => `أهلاً وسهلاً${name} فيك بالبنك الإسلامي الفلسطيني 🌟 أنا المساعد الآلي، كيف بقدر أخدمك اليوم؟`,
        en: name => `Hello${name} and welcome to Palestine Islamic Bank 🌟 I'm the automated assistant. How can I help you today?`
    },
    lowSignal: {
        ar: 'وصلتني رسالتك بس ما قدرت أقرأ محتواها 🤔 ممكن تكتبلي طلبك بالكلمات؟',
        en: "I received your message but couldn't read its content 🤔 Could you please type your request in words?"
    },
    gibberish: {
        ar: 'ما قدرت أفهم رسالتك 🤔 ممكن توضّح طلبك بجملة بسيطة؟ مثلاً: "بدي أعرف رصيدي" أو "نسيت كلمة المرور" أو "أسعار العملات".',
        en: 'I couldn\'t understand your message 🤔 Could you clarify in a simple sentence? For example: "check my balance", "forgot my password", or "currency rates".'
    },
    humanRequest: {
        ar: 'تمام، رح أحوّلك لموظف مختص حالاً. لحظات من فضلك 🙏',
        en: "Sure, I'll transfer you to a specialist right away. One moment please 🙏"
    },
    negative: {
        ar: 'أنا آسف على الإزعاج. حوّلت محادثتك لموظف مختص رح يتواصل معك حالاً لحل الموضوع 🙏',
        en: "I'm sorry for the inconvenience. I've transferred your chat to a specialist who will contact you right away 🙏"
    },
    noKnowledge: {
        ar: 'سؤالك يحتاج موظف مختص حتى أعطيك جواب دقيق. حوّلتك للفريق ورح يردوا عليك بأقرب وقت 🙏',
        en: 'Your question needs a specialist to give you an accurate answer. I\'ve transferred you to the team and they\'ll reply shortly 🙏'
    },
    transferGeneric: {
        ar: 'حوّلتك لموظف مختص رح يساعدك حالاً 🙏',
        en: "I've transferred you to a specialist who will help you right away 🙏"
    },
    trollWarning: {
        ar: 'واضح إنه ما في استفسار بنكي 🙂 أنا مخصص لخدمات البنك الإسلامي الفلسطيني فقط. إذا عندك طلب حقيقي اكتبه وبساعدك فوراً.',
        en: "It seems there's no banking inquiry 🙂 I'm dedicated to Palestine Islamic Bank services only. If you have a real request, type it and I'll help right away."
    },
    error: {
        ar: 'صار في خلل بسيط، حوّلتك لموظف مختص رح يردّ عليك 🙏',
        en: 'A small issue occurred, so I\'ve transferred you to a specialist who will reply 🙏'
    }
};

// إزالة تاغات HTML وتنظيف المسافات — للمحتوى المسحوب من المواقع
function stripHtml(str) {
    return (str || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * تنظيف نهائي لنص الرد قبل إرساله للعميل.
 * النماذج المجانية تسرّب أحياناً أحرفاً لاتينية أو رموز تنسيق (ماركداون/جداول)
 * ملتصقة بالكلمات العربية (مثل «تأكدd|»)، فنزيلها مع الحفاظ على الروابط والأرقام.
 */
function cleanArabicReply(str) {
    let s = str || '';

    // 1) احفظ الروابط مؤقتاً حتى لا يمسّها التنظيف
    const urls = [];
    s = s.replace(/https?:\/\/[^\s)]+/gi, (m) => {
        urls.push(m);
        return `@@URL${urls.length - 1}@@`;
    });

    // 2) أزل رموز التنسيق التي لا مكان لها في رسالة دردشة (ماركداون/جداول/كود)
    s = s.replace(/[*#`~|_]{1,}/g, ' ');

    // 3) أزل الأحرف اللاتينية الملتصقة مباشرة بحرف عربي (تسرّب/تشويش)
    //    مثل: «تأكدd» → «تأكد» ، «ATMالصراف» → «الصراف»
    s = s.replace(/([؀-ۿ])[A-Za-z]+/g, '$1');
    s = s.replace(/[A-Za-z]+([؀-ۿ])/g, '$1');

    // 4) أزل أي حرف لاتيني مفرد قائم بذاته (شبه مؤكد أنه تشويش)
    s = s.replace(/(^|\s)[A-Za-z](?=\s|$)/g, '$1');

    // 5) نظّف المسافات الزائدة وفراغ ما قبل علامات الترقيم
    s = s.replace(/[ 	]+([،.,!؟?:])/g, '$1')
         .replace(/[ \t]{2,}/g, ' ')
         .replace(/\n{3,}/g, '\n\n')
         .trim();

    // 6) أعِد الروابط
    s = s.replace(/@@URL(\d+)@@/g, (_, i) => (urls[Number(i)] !== undefined ? urls[Number(i)] : ''));

    return s.trim();
}

const pick = (key, lang) => {
    const m = MSG[key];
    const v = m[lang] || m.ar;
    return typeof v === 'function' ? v : v;
};

// عبارات صريحة تدل أن العميل يريد موظفاً بشرياً → تصعيد فوري
const HUMAN_REQUEST_PATTERNS = [
    'بدي موظف', 'بدي حدا', 'بدي احكي مع', 'موظف حقيقي', 'بدي اكلم', 'وصلني بموظف',
    'مش بوت', 'انت بوت', 'بدي انسان', 'تحويل لموظف', 'بدي شخص', 'agent', 'human'
];

// فئات تُصعَّد دائماً للبشر (حساسة أو شكوى)
const ALWAYS_ESCALATE_CATEGORIES = ['شكاوى', 'احتيال', 'رسوم غير متوقعة'];

// تحيات بسيطة يردّها البوت بترحيب بدل ما يصعّدها
const GREETING_PATTERNS = [
    /^(مرحبا|مرحبًا|أهلا|اهلا|اهلاً|أهلاً|هلا|هلو|السلام عليكم|وعليكم السلام|صباح الخير|مساء الخير|كيفك|كيف حالك|hello|hi|hey)[\s\.\!\?،,]*$/i
];

function isGreeting(text) {
    const t = (text || '').trim();
    return GREETING_PATTERNS.some(p => p.test(t));
}

function wantsHuman(text) {
    const t = (text || '').toLowerCase();
    return HUMAN_REQUEST_PATTERNS.some(p => t.includes(p));
}

/**
 * استرجاع أفضل مدخلات قاعدة المعرفة المرتبطة بالرسالة (RAG بسيط بالكلمات المفتاحية).
 */
async function retrieveKnowledge(text, category) {
    // (أ) بحث دلالي عبر pgvector إن توفّرت الـ embeddings (الأدق)
    try {
        const { embedOne, toVectorLiteral } = require('./embeddingService');
        const vec = await embedOne(text);
        if (vec) {
            const { data: matches, error } = await supabase.rpc('match_knowledge', {
                query_embedding: toVectorLiteral(vec),
                match_count: 6
            });
            if (!error && matches && matches.length > 0) {
                console.log(`🔎 [Bot] Semantic retrieval: ${matches.length} matches (top sim=${matches[0].similarity?.toFixed(2)}).`);
                return matches;
            }
        }
    } catch (e) {
        console.warn('⚠️ [Bot] Semantic search failed, using keyword fallback:', e.message);
    }

    // (ب) رجوع تلقائي: استرجاع بالكلمات المفتاحية (إذا تعطّل الـ embeddings)
    const { data: kb } = await supabase
        .from('knowledge_base')
        .select('title, answer, category, keywords, source, source_url')
        .eq('is_active', true);

    if (!kb || kb.length === 0) return [];

    const lower = (text || '').toLowerCase();
    // كلمات سؤال العميل (3 أحرف فأكثر) لمطابقة التداخل مع نص المقطع
    const queryWords = (lower.match(/[؀-ۿa-z]{3,}/g) || []).filter((w, i, a) => a.indexOf(w) === i);

    const scored = kb.map(entry => {
        let score = 0;
        // (1) مطابقة الكلمات المفتاحية
        (entry.keywords || []).forEach(k => { if (k && lower.includes(k.toLowerCase())) score += 2; });
        // (2) مطابقة التصنيف
        if (category && entry.category === category) score += 3;
        // (3) تداخل كلمات السؤال مع عنوان+نص المقطع (مهم لمحتوى الموقع)
        const body = `${entry.title || ''} ${entry.answer || ''}`.toLowerCase();
        queryWords.forEach(w => { if (body.includes(w)) score += 1; });
        // (4) أفضلية للمحتوى المعتمد يدوياً على المسحوب من الموقع
        if (entry.source === 'manual') score += 1.5;
        return { entry, score };
    });

    return scored
        .filter(s => s.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 6)
        .map(s => s.entry);
}

/**
 * إرسال رسالة باسم البوت وحفظها (sender_type='employee' حتى يظهر بنفس جهة ردود الموظفين).
 */
async function sendBotMessage(customerPhone, text, conversationId) {
    const { sendWhatsAppMessage } = require('./whatsappService');
    await sendWhatsAppMessage(customerPhone, text, conversationId, BOT_SENDER_NAME);
}

/**
 * يصعّد المحادثة لموظف بشري: يطفي البوت، يعلّم المحادثة كمصعّدة، يرسل رسالة طمأنة، ويُشعر الموظفين.
 */
async function escalateToHuman(conversationId, customerPhone, holdingMessage) {
    await supabase.from('conversations')
        .update({ bot_enabled: false, bot_escalated: true })
        .eq('id', conversationId);

    if (holdingMessage) {
        await sendBotMessage(customerPhone, holdingMessage, conversationId);
    }

    // إشعار الموظفين أن في حالة محوّلة من البوت تنتظر تدخّلاً بشرياً
    try {
        await aiService.sendBotEscalationNotification?.(conversationId, customerPhone);
    } catch (_) {}

    console.log(`🤝 [Bot] Escalated conversation ${conversationId} to human.`);
}

/**
 * الدور الرئيسي للبوت: يقرر هل يرد من قاعدة المعرفة أم يصعّد للموظف.
 * @param {object} ctx { conversationId, customerPhone, text, sentiment, category }
 */
async function handleBotTurn({ conversationId, customerPhone, text, sentiment, category, messageSentAt }) {
    const { isLowSignal, isGibberish, truncate, detectLang } = require('../utils/textUtils');
    const { getMemory, formatMemoryForPrompt, updateCustomerMemory } = require('./memoryService');

    const lang = detectLang(text); // 'ar' أو 'en' — البوت يرد بنفس لغة العميل

    try {
        // (0.0) Debounce ذكي: لو وصلت رسائل أحدث من هاي (رشقة سريعة)، نتجاهل الحالية
        //        ونخلّي الأحدث يرد مرة وحدة (البوت يقرر يرد على الأخيرة بس).
        if (messageSentAt) {
            await new Promise(r => setTimeout(r, 300)); // مهلة مخففة لتجميع الرشقة
            const { data: newer } = await supabase
                .from('conversation_messages')
                .select('id')
                .eq('conversation_id', conversationId)
                .eq('sender_type', 'customer')
                .gt('sent_at', messageSentAt)
                .limit(1);
            if (newer && newer.length > 0) {
                console.log(`⏭️ [Bot] Superseded by a newer message — skipping reply for ${conversationId}.`);
                return;
            }
        }

        // (0.5) مدخلات غير مفهومة (إيموجي/علامات فقط أو دق عشوائي) → توضيح فوري، بلا ذاكرة ولا تصعيد ولا بحث
        if (isLowSignal(text)) {
            return sendBotMessage(customerPhone, pick('lowSignal', lang), conversationId);
        }
        if (isGibberish(text)) {
            return sendBotMessage(customerPhone, pick('gibberish', lang), conversationId);
        }

        // ذاكرة العميل + استرجاع المعرفة + سياق المحادثة — بالتوازي لتسريع الرد
        const [memory, knowledge, recentMessages] = await Promise.all([
            getMemory(customerPhone).catch(() => null),
            retrieveKnowledge(text, category),
            supabase
                .from('conversation_messages')
                .select('content, sender_type')
                .eq('conversation_id', conversationId)
                .order('sent_at', { ascending: false })
                .limit(6)
                .then(r => r.data)
                .catch(() => null)
        ]);

        // (0) تحية بسيطة → ترحيب فوري بالاسم إن عرفناه
        if (isGreeting(text)) {
            const name = memory?.customer_name ? ` ${memory.customer_name}` : '';
            return sendBotMessage(customerPhone, MSG.greeting[lang](name), conversationId);
        }

        // من هنا الرسالة ذات معنى → نحدّث ذاكرة العميل بالخلفية (لا يؤخّر الرد)
        setTimeout(() => {
            updateCustomerMemory(conversationId, customerPhone, category, lang).catch(() => {});
        }, 5000);

        // (1) قواعد تصعيد صارمة قبل أي استدعاء AI
        if (wantsHuman(text)) {
            return escalateToHuman(conversationId, customerPhone, pick('humanRequest', lang));
        }
        // التصنيفات الحساسة دائماً تحتاج موظف بشري (بغض النظر عن المشاعر)
        if (ALWAYS_ESCALATE_CATEGORIES.includes(category)) {
            return escalateToHuman(conversationId, customerPhone, pick('negative', lang));
        }
        // المشاعر السلبية: نحاول نجاوب أولاً — إذا ما في معرفة كافية نصعّد لاحقاً

        // (1.5a) سؤال عن الفروع → جلب مباشر من موقع البنك
        const { isBranchQuery, formatBranchMessage } = require('./branchService');
        if (isBranchQuery(text)) {
            const msg = await formatBranchMessage(text, lang);
            if (msg) {
                await sendBotMessage(customerPhone, msg, conversationId);
                console.log(`🏦 [Bot] Sent live branch info to ${conversationId}.`);
                return;
            }
            // فشل جلب بيانات الفروع → تصعيد
            return escalateToHuman(conversationId, customerPhone, pick('transferGeneric', lang));
        }

        // (1.5b) سؤال عن أسعار العملات → جلب حيّ من موقع البنك (محدّث لحظياً)
        const { isCurrencyQuery, fetchRates, formatRatesMessage, selectRelevantRates, tryConversionMessage } = require('./currencyService');
        if (isCurrencyQuery(text)) {
            const allRates = await fetchRates();

            // أولاً: هل هو طلب تحويل مبلغ؟ ("100 دولار كم شيكل")
            const conversionMsg = tryConversionMessage(text, allRates, lang);
            if (conversionMsg) {
                await sendBotMessage(customerPhone, conversionMsg, conversationId);
                console.log(`🧮 [Bot] Sent currency conversion to ${conversationId}.`);
                return;
            }

            const rates = selectRelevantRates(text, allRates); // يركّز على العملة المطلوبة
            const msg = formatRatesMessage(rates, lang);
            if (msg) {
                await sendBotMessage(customerPhone, msg, conversationId);
                console.log(`💱 [Bot] Sent live currency rates to ${conversationId}.`);
                return;
            }
            // فشل جلب الأسعار → تصعيد بدل إعطاء معلومة قديمة
            return escalateToHuman(conversationId, customerPhone, pick('transferGeneric', lang));
        }

        if (knowledge.length === 0) {
            // ما لقينا معرفة → ما نخترع، نصعّد
            return escalateToHuman(conversationId, customerPhone, pick('noKnowledge', lang));
        }

        // (3) بناء سياق المحادثة من النتائج الجاهزة
        let contextText = text;
        try {
            if (recentMessages?.length) {
                contextText = recentMessages.reverse()
                    .map(m => `${m.sender_type === 'customer' ? 'العميل' : 'البنك'}: ${m.content}`)
                    .join('\n');
            }
        } catch (_) {}

        const kbText = knowledge.map((k, i) => {
            const link = k.source_url ? `\nالمصدر: ${k.source_url}` : '';
            return `[${i + 1}] ${stripHtml(k.title)}\n${stripHtml(k.answer)}${link}`;
        }).join('\n\n');

        const memoryBlock = formatMemoryForPrompt(memory);

        const prompt = `أنت مساعد آلي رسمي لخدمة عملاء البنك الإسلامي الفلسطيني، تتحدث باللهجة الفلسطينية البيضاء بأسلوب ودود ومحترف.

معلومات معتمدة (المصدر الوحيد المسموح للإجابة):
"""
${kbText}
"""
${memoryBlock ? `\n${memoryBlock}\n` : ''}
سياق المحادثة السابقة:
"""
${truncate(contextText, 1500)}
"""

رسالة العميل الحالية: "${truncate(text, 800)}"

تعليمات الجواب:
- افهم قصد العميل بدقة وأجب على سؤاله المحدَّد فقط — لا تسرد كل الخدمات أو تفاصيل لم يطلبها.
- اربط بسياق الرسائل السابقة إذا كان سؤاله مكمّلاً لما قبله.
- خلّي الرد مختصراً ومنظّماً وسهل القراءة (عادةً 5–7 أسطر كحد أقصى). لا تُطِل بلا داعٍ.
- إذا توفّر رابط صفحة بنك ذو صلة ضمن "المصدر"، اذكره باختصار في سطر مستقل.
- اختم بسؤال قصير ومتنوّع فقط إذا كان يلزم توضيح أكثر.

تنسيق الرد (مهم جداً — لتظهر الرسالة مرتّبة على واتساب):
- ابدأ بجملة افتتاحية قصيرة في سطر واحد تلخّص الجواب.
- استخدم «• » فقط إذا كان في عنصرين أو أكثر، وكل عنصر في سطر مستقل. ممنوع منعاً باتاً وضع «•» لعنصر واحد أو في منتصف جملة.
- إذا كان الجواب معلومة واحدة، اكتبها كجملة عادية واضحة بدون أي «•».
- اترك سطراً فارغاً بين المقدمة والقائمة، وبين القائمة والخاتمة.
- ممنوع كتابة فقرة طويلة متلاصقة بلا فواصل؛ قسّم المعلومة إلى أسطر قصيرة واضحة.
- إذا كانت العناصر كثيرة، اذكر أهم 4–6 فقط ثم اعرض إرسال المزيد إن رغب العميل.

جودة الصياغة (إلزامي — خطأ هنا يعني رد خاطئ):
1. أعد صياغة كل المعلومات بأسلوبك أنت بالكامل — يُحظر حرفياً نسخ أي كلمة إنجليزية أو اسم تقني أو عنوان HTML أو كود أو رمز من المصادر. إذا صادفت مصطلحاً إنجليزياً، ترجمه أو استبدله بوصف عربي.
2. الصيغة النحوية: اسم العميل "${memory?.customer_name || ''}". إذا كان الاسم مؤنثاً (مثل بثينة، سارة، رنا...) فاستخدم صيغة المؤنث دائماً (تقدري، تختاري، تطبعي، ستجدين). إذا مذكّر أو مجهول فاستخدم المذكر أو صيغة محايدة.
3. لا تبدأ بتحية ولا باسم العميل إلا إذا كانت رسالته الحالية مجرد تحية. ادخل مباشرة في صلب الإجابة.
4. لا تكرّر جملة «هل تحتاج مساعدة إضافية؟» بنفس الصياغة في كل رد — نوّع الخاتمة.
5. اكتب عربية سليمة إملائياً 100%، ولا تخلط أي حرف لاتيني داخل الكلمات العربية. ممنوع نهائياً استخدام رموز التنسيق (* # | ~ _ أو الجداول أو النجوم أو الشرطات كتعداد). استخدم التعداد بعلامة «•» أو أرقام عربية عادية فقط، واكتب الأرقام بالصيغة العربية الاعتيادية (1 2 3).

قواعد صارمة (للأمان):
- أجب فقط من "المعلومات المعتمدة" أعلاه. ممنوع منعاً باتاً اختراع أرقام أو رسوم أو خطوات أو مواعيد غير موجودة.
- لا تطلب أبداً كلمة المرور أو الرقم السري الكامل أو رمز CVV.

اللغة: ${lang === 'en'
    ? 'The customer wrote in English — reply in clear, professional English.'
    : 'العميل كتب بالعربية — رد باللهجة الفلسطينية البيضاء البسيطة.'}

طريقة الرد:
- إذا كانت رسالة العميل غير مفهومة أو غير مكتملة أو لا تحمل سؤالاً بنكياً واضحاً (مثل كلام عشوائي أو غير مترابط): لا تخمّن ولا تُسقِط عليها معلومة سابقة، ولا تعيد ردّك السابق. اطلب توضيحاً بلطف بجملة واحدة فقط، مثل: «ممكن توضّحلي أكثر شو الخدمة أو المعلومة يلي بتحتاجها؟».
- لا تكرّر محتوى ردّك السابق في المحادثة. إذا لم يقدّم العميل معلومة جديدة تستدعي رداً مختلفاً، اطلب توضيحاً بدل إعادة نفس الجواب.
- إذا سؤال العميل لا علاقة له بالخدمات البنكية (صحة، طبخ، رياضة، أي موضوع آخر): أجبه بجملة واحدة فقط تشرح أنك متخصص بخدمات البنك الإسلامي الفلسطيني، واعرض مساعدته في أي استفسار بنكي. لا تذكر أي معلومات بنكية ولا تطلب رقم الحساب.
- إذا قدرت تجاوب من "المعلومات المعتمدة": اكتب ردّك للعميل مباشرةً كنص عادي فقط (بدون JSON وبدون أي رموز تنسيق).
- إذا المعلومات لا تكفي للإجابة بثقة، أو الحالة تحتاج موظف بشري (إيقاف بطاقة، كشف رصيد، تحديث بيانات، شكوى): اكتب كلمة واحدة فقط بالضبط: TRANSFER`;

        const raw = (await aiService.generateRawCompletion(prompt) || '').trim();

        // إشارة التصعيد: الرد فارغ، أو ظهور رمز التحكم TRANSFER في أي موضع من الرد
        // (النموذج يكتبه بأحرف كبيرة كرمز مستقل — قد يأتي وحده أو في نهاية رد طويل)
        const wantsTransfer = !raw
            || /\bTRANSFER\b/.test(raw)
            || (raw.length < 25 && /transfer/i.test(raw));

        if (wantsTransfer) {
            return escalateToHuman(conversationId, customerPhone, pick('transferGeneric', lang));
        }

        // تنظيف أي بقايا تنسيق (أسوار كود أو JSON لو رجّعها بالغلط)
        let reply = raw.replace(/```[a-z]*/gi, '').replace(/```/g, '').trim();

        // حماية أخيرة: إزالة رمز التحكم TRANSFER لو تسرّب داخل النص قبل الإرسال للعميل
        reply = reply.replace(/\bTRANSFER\b/g, '').replace(/[ \t]{2,}/g, ' ').trim();
        const jsonReply = reply.match(/"reply"\s*:\s*"([\s\S]*?)"\s*[},]/);
        if (jsonReply) reply = jsonReply[1].replace(/\\n/g, '\n').trim();

        // حذف حروف من لغات أجنبية تتسرّب أحياناً من النماذج المجانية
        // (ديفاناغاري، الفيتنامية، الصينية، الكورية، اليابانية، التايلاندية...)
        reply = reply
            .replace(/[ऀ-ॿ]+/g, '')   // ديفاناغاري (هندية)
            .replace(/[Ḁ-ỿ̀-ͯ]/g, c => {
                // الإبقاء على أحرف لاتينية بسيطة فقط، حذف الـ diacritics الفيتنامية وما شابهها
                const base = c.normalize('NFD')[0];
                return /[a-zA-Z]/.test(base) ? base : '';
            })
            .replace(/[一-鿿぀-ヿ가-힯฀-๿]+/g, '') // صيني/ياباني/كوري/تايلاندي
            .replace(/[ 	]{2,}/g, ' ')
            .trim();

        // حماية إضافية: إذا تسرّب مصطلح إنجليزي خام يشبه كود أو HTML في بداية الرد → حذف البادئة
        const suspiciousPrefix = reply.match(/^[a-zA-Z][a-zA-Z0-9\-]{2,}\s*[\n\r]/);
        if (suspiciousPrefix) {
            reply = reply.slice(suspiciousPrefix[0].length).trim();
        }

        // إذا الرد فارغ أو قصير جداً بعد التنظيف → تصعيد بدل إرسال هراء
        // تنظيف نهائي محكم: إزالة الرموز والأحرف اللاتينية الملتصقة بالعربي قبل الإرسال
        reply = cleanArabicReply(reply);

        if (!reply || reply.length < 15) {
            return escalateToHuman(conversationId, customerPhone, pick('transferGeneric', lang));
        }

        await sendBotMessage(customerPhone, reply, conversationId);
        console.log(`🤖 [Bot] Answered conversation ${conversationId} from knowledge base.`);
    } catch (err) {
        console.error('❌ [Bot Turn Error]:', err.message);
        // عند أي خطأ: صعّد بأمان بدل ما نترك العميل بلا رد
        try {
            await escalateToHuman(conversationId, customerPhone, pick('error', lang));
        } catch (_) {}
    }
}

module.exports = { handleBotTurn, BOT_SENDER_NAME, escalateToHuman };
