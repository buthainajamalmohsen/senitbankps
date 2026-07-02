/**
 * سكريبت لإضافة محادثات تجريبية لكل الفئات في قاعدة البيانات
 * تشغيل: node scripts/seed_categories.js
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

const AGENT_ID = process.env.DEFAULT_AGENT_ID;

// محادثات تجريبية واقعية لكل فئة
const seedData = [
    // ── مشاكل التطبيق ──
    {
        category: 'مشاكل التطبيق', sentiment: 'negative',
        customer_name: 'أحمد محمد العلي', customer_phone: '+970591111001',
        messages: [
            { sender: 'customer', content: 'مرحبا، تطبيق البنك ما بيفتح معي من أمس' },
            { sender: 'agent', content: 'أهلاً أحمد، نعتذر عن الإزعاج. هل جربت تحديث التطبيق من المتجر؟' },
            { sender: 'customer', content: 'آه جربت بس ما فاد' },
            { sender: 'agent', content: 'سنقوم بفحص الأمر فوراً وسنعود إليك خلال ساعة. شكراً لصبرك.' },
        ]
    },
    {
        category: 'مشاكل التطبيق', sentiment: 'negative',
        customer_name: 'ريم خالد ناصر', customer_phone: '+970592111002',
        messages: [
            { sender: 'customer', content: 'التطبيق يتعطل كل مرة بحاول أدخل على حسابي' },
            { sender: 'agent', content: 'نعتذر عن هذه المشكلة. ما نوع هاتفك ونظام التشغيل؟' },
            { sender: 'customer', content: 'أيفون 13 iOS 17' },
            { sender: 'agent', content: 'شكراً. سنُرسل تحديثاً قريباً يحل المشكلة مع iOS 17.' },
        ]
    },

    // ── تأخر التحويلات ──
    {
        category: 'تأخر التحويلات', sentiment: 'negative',
        customer_name: 'محمود سالم أبو غزة', customer_phone: '+970593111003',
        messages: [
            { sender: 'customer', content: 'أرسلت تحويلاً بالأمس ولم يصل حتى الآن' },
            { sender: 'agent', content: 'أهلاً محمود، هل يمكنك تزويدنا برقم العملية؟' },
            { sender: 'customer', content: 'رقم العملية: TXN-20260310-4821' },
            { sender: 'agent', content: 'نتابع الأمر الآن. التحويلات الدولية تستغرق 24-48 ساعة عملية.' },
        ]
    },
    {
        category: 'تأخر التحويلات', sentiment: 'negative',
        customer_name: 'سارة يوسف عبد الرحمن', customer_phone: '+970594111004',
        messages: [
            { sender: 'customer', content: 'تحويلي تأخر أكثر من يومين ما فهمت السبب' },
            { sender: 'agent', content: 'نعتذر. في بعض الأحيان يتأخر التحويل بسبب التحقق الأمني. سنفحص حالتك.' },
            { sender: 'customer', content: 'متى تقريباً يوصل؟' },
            { sender: 'agent', content: 'خلال 24 ساعة على الأكثر. سنُرسل لك إشعاراً فور إتمامه.' },
        ]
    },

    // ── استفسارات الرصيد ──
    {
        category: 'استفسارات الرصيد', sentiment: 'neutral',
        customer_name: 'خالد عمر الزيادي', customer_phone: '+970595111005',
        messages: [
            { sender: 'customer', content: 'السلام عليكم، بدي أعرف رصيدي الحالي' },
            { sender: 'agent', content: 'وعليكم السلام. يمكنك معرفة رصيدك عبر: التطبيق > حساباتي > عرض الرصيد.' },
            { sender: 'customer', content: 'التطبيق ما بيشتغل معي' },
            { sender: 'agent', content: 'رصيدك الحالي 1,250 شيكل. هل تحتاج شيئاً آخر؟' },
        ]
    },
    {
        category: 'استفسارات الرصيد', sentiment: 'neutral',
        customer_name: 'نادية فارس قاسم', customer_phone: '+970596111006',
        messages: [
            { sender: 'customer', content: 'بدي كشف حساب لآخر 3 أشهر' },
            { sender: 'agent', content: 'بكل سرور. يمكنك تنزيله من التطبيق > حسابات > كشف الحساب أو سنُرسله على بريدك.' },
            { sender: 'customer', content: 'ابعتوه على الإيميل من فضلكم' },
            { sender: 'agent', content: 'تم إرسال كشف الحساب على بريدك المسجل. قد يستغرق بضع دقائق.' },
        ]
    },

    // ── إعادة تعيين كلمة المرور ──
    {
        category: 'إعادة تعيين كلمة المرور', sentiment: 'neutral',
        customer_name: 'عمر حسن شكر', customer_phone: '+970597111007',
        messages: [
            { sender: 'customer', content: 'نسيت كلمة المرور ولا أقدر أدخل للتطبيق' },
            { sender: 'agent', content: 'لا تقلق. اضغط على "نسيت كلمة المرور" في شاشة الدخول وأدخل رقم هاتفك.' },
            { sender: 'customer', content: 'ما وصلتني رسالة' },
            { sender: 'agent', content: 'تأكد أن الرقم المدخل هو +970597111007 وانتظر دقيقتين. إذا لم تصل راسلنا مجدداً.' },
        ]
    },
    {
        category: 'إعادة تعيين كلمة المرور', sentiment: 'neutral',
        customer_name: 'هبة جمال يوسف', customer_phone: '+970598111008',
        messages: [
            { sender: 'customer', content: 'حسابي مقفل بسبب إدخال كلمة المرور الخاطئة كثيراً' },
            { sender: 'agent', content: 'أهلاً هبة. لفتح الحساب يجب التحقق من هويتك. هل يمكنك زيارة أقرب فرع؟' },
            { sender: 'customer', content: 'في طريقة أونلاين؟' },
            { sender: 'agent', content: 'نعم! يمكنك رفع صورة الهوية عبر التطبيق > الدعم > فتح الحساب المقفل.' },
        ]
    },

    // ── مشاكل البطاقة ──
    {
        category: 'مشاكل البطاقة', sentiment: 'negative',
        customer_name: 'يوسف إبراهيم داود', customer_phone: '+970599111009',
        messages: [
            { sender: 'customer', content: 'بطاقتي البنكية ما بتشتغل في المحلات' },
            { sender: 'agent', content: 'نعتذر عن هذا الإزعاج. هل جربت استخدامها في الصراف؟' },
            { sender: 'customer', content: 'آه الصراف اشتغل بس المحلات لا' },
            { sender: 'agent', content: 'المشكلة في نقاط البيع. سنعيد تفعيل خاصية POS على بطاقتك خلال ساعة.' },
        ]
    },
    {
        category: 'مشاكل البطاقة', sentiment: 'negative',
        customer_name: 'آلاء سمير نصر', customer_phone: '+970591211010',
        messages: [
            { sender: 'customer', content: 'أعتقد بطاقتي مسروقة، بدي أوقفها' },
            { sender: 'agent', content: 'فوراً! سنوقف البطاقة الآن. هل تؤكد revoking البطاقة المنتهية بـ 4821؟' },
            { sender: 'customer', content: 'نعم هي نفسها' },
            { sender: 'agent', content: 'تم إيقاف البطاقة بنجاح 🔒 سيصلك كارت بديل خلال 5 أيام عمل.' },
        ]
    },

    // ── رسوم غير متوقعة ──
    {
        category: 'رسوم غير متوقعة', sentiment: 'negative',
        customer_name: 'فادي وليد عيسى', customer_phone: '+970592211011',
        messages: [
            { sender: 'customer', content: 'خصموا من حسابي 50 شيكل ما فهمت السبب' },
            { sender: 'agent', content: 'سنفحص الأمر. هل يمكنك تزويدنا بتاريخ الخصم؟' },
            { sender: 'customer', content: 'اليوم الساعة 10:30 صباحاً' },
            { sender: 'agent', content: 'هذه رسوم الاشتراك السنوي للبطاقة. سنُرسل لك بياناً تفصيلياً على بريدك.' },
        ]
    },
    {
        category: 'رسوم غير متوقعة', sentiment: 'negative',
        customer_name: 'رنا أحمد البشير', customer_phone: '+970593211012',
        messages: [
            { sender: 'customer', content: 'في رسوم مجهولة على حسابي من أسبوع' },
            { sender: 'agent', content: 'أفهم قلقك. سنراجع المعاملات ونُرسل لك تقريراً كاملاً.' },
            { sender: 'customer', content: 'شكراً' },
            { sender: 'agent', content: 'تمت المراجعة. الرسوم من خدمة مشترك بها. هل تريد إلغاءها؟' },
        ]
    },

    // ── تحديث البيانات ──
    {
        category: 'تحديث البيانات', sentiment: 'neutral',
        customer_name: 'كريم سعد الدين', customer_phone: '+970594211013',
        messages: [
            { sender: 'customer', content: 'بدي أغير رقم هاتفي المسجل في البنك' },
            { sender: 'agent', content: 'لتغيير رقم الهاتف لأسباب أمنية يجب التحقق منك. هل تستطيع المجيء للفرع؟' },
            { sender: 'customer', content: 'في طريقة أونلاين؟' },
            { sender: 'agent', content: 'نعم، عبر التطبيق > الإعدادات > تحديث البيانات الشخصية مع رفع الهوية.' },
        ]
    },
    {
        category: 'تحديث البيانات', sentiment: 'neutral',
        customer_name: 'سلمى طارق مصطفى', customer_phone: '+970595211014',
        messages: [
            { sender: 'customer', content: 'بدي أحدث عنواني لأني انتقلت لمنطقة جديدة' },
            { sender: 'agent', content: 'يمكنك تحديث العنوان من التطبيق أو زيارة أقرب فرع.' },
            { sender: 'customer', content: 'وين في التطبيق تحديداً؟' },
            { sender: 'agent', content: 'التطبيق > ملفي الشخصي > تعديل البيانات > العنوان. ثم احفظ.' },
        ]
    },

    // ── ATM ──
    {
        category: 'ATM', sentiment: 'negative',
        customer_name: 'حسن نبيل العمري', customer_phone: '+970596211015',
        messages: [
            { sender: 'customer', content: 'الصراف في شارع الوحدة ما عنده فلوس من يومين' },
            { sender: 'agent', content: 'شكراً لإبلاغنا. سنُرسل فريق الصيانة لإعادة تعبئة الصراف اليوم.' },
            { sender: 'customer', content: 'وين أقرب صراف فيه رصيد؟' },
            { sender: 'agent', content: 'أقرب صراف في شارع الجلاء مفتوح ومتاح 24/7.' },
        ]
    },
    {
        category: 'ATM', sentiment: 'negative',
        customer_name: 'إيمان ربحي حسين', customer_phone: '+970597211016',
        messages: [
            { sender: 'customer', content: 'الصراف بلع كارتي ولم يرجعه' },
            { sender: 'agent', content: 'نعتذر كثيراً! هل يمكنك إطلاعنا على رقم الصراف المكتوب عليه؟' },
            { sender: 'customer', content: 'ATM-127 في مجمع الرام' },
            { sender: 'agent', content: 'تم إعلام الفريق. الكارت محفوظ. يمكنك استلامه من الفرع بهويتك.' },
        ]
    },

    // ── خدمات إلكترونية ──
    {
        category: 'خدمات إلكترونية', sentiment: 'neutral',
        customer_name: 'طارق نزار البيك', customer_phone: '+970598211017',
        messages: [
            { sender: 'customer', content: 'كيف أفعّل خدمة الدفع الإلكتروني عبر الجوال؟' },
            { sender: 'agent', content: 'أهلاً! من التطبيق: الخدمات > المحفظة الإلكترونية > تفعيل الدفع.' },
            { sender: 'customer', content: 'شكراً سهّلتلي' },
            { sender: 'agent', content: 'بكل سرور! إذا احتجت مساعدة نحن هنا دائماً 😊' },
        ]
    },

    // ── طلبات ──
    {
        category: 'طلبات', sentiment: 'neutral',
        customer_name: 'لينا وائل حسن', customer_phone: '+970599211018',
        messages: [
            { sender: 'customer', content: 'بدي أفتح حساب توفير جديد' },
            { sender: 'agent', content: 'يسعدنا خدمتك! يمكن فتح حساب التوفير إلكترونياً من التطبيق > الحسابات > فتح حساب جديد.' },
            { sender: 'customer', content: 'هل هناك حد أدنى؟' },
            { sender: 'agent', content: 'الحد الأدنى 200 شيكل فقط مع فائدة سنوية 2.5%. هل تريد المتابعة؟' },
        ]
    },

    // ── شكاوى ──
    {
        category: 'شكاوى', sentiment: 'negative',
        customer_name: 'راشد قاسم الزيد', customer_phone: '+970591311019',
        messages: [
            { sender: 'customer', content: 'الموظف في الفرع تعامل معي بشكل سيء جداً' },
            { sender: 'agent', content: 'نعتذر جداً عن هذا التجربة السيئة. سنتخذ الإجراءات اللازمة.' },
            { sender: 'customer', content: 'أنا زبون منذ 10 سنوات وما توقعت هذا' },
            { sender: 'agent', content: 'شكواك مقيّدة بالرقم SR-2026-0891 وسيتواصل معك مدير الفرع خلال 48 ساعة.' },
        ]
    },

    // ── احتيال ──
    {
        category: 'احتيال', sentiment: 'negative',
        customer_name: 'وليد نور حداد', customer_phone: '+970592311020',
        messages: [
            { sender: 'customer', content: 'أعتقد أن أحداً سرق بياناتي البنكية وسحب أموال' },
            { sender: 'agent', content: 'هذا أمر خطير جداً! أوقفنا حسابك احترازياً الآن. هل تؤكد ذلك؟' },
            { sender: 'customer', content: 'نعم! في معاملات غريبة ما قمت بها' },
            { sender: 'agent', content: 'فريق الأمن يتابع الآن 🚨 سنتواصل معك هاتفياً خلال 15 دقيقة.' },
        ]
    },

    // ── استفسارات عامة ──
    {
        category: 'استفسارات عامة', sentiment: 'positive',
        customer_name: 'منى أسامة جبر', customer_phone: '+970593311021',
        messages: [
            { sender: 'customer', content: 'مرحبا، ما هي أوقات عمل الفروع يوم الجمعة؟' },
            { sender: 'agent', content: 'أهلاً منى! فروعنا يوم الجمعة من 9 صباحاً حتى 12 ظهراً.' },
            { sender: 'customer', content: 'شكراً جزيلاً على المعلومة' },
            { sender: 'agent', content: 'العفو! أي شيء آخر يمكننا مساعدتك به؟' },
        ]
    },
];

async function seed() {
    console.log(`\n🌱 بدء إضافة ${seedData.length} محادثة تجريبية...\n`);
    let success = 0, failed = 0;

    for (const item of seedData) {
        try {
            // إنشاء المحادثة
            const { data: conv, error: convErr } = await supabase
                .from('conversations')
                .insert({
                    customer_name: item.customer_name,
                    customer_phone: item.customer_phone,
                    channel: 'whatsapp',
                    status: Math.random() > 0.4 ? 'active' : (Math.random() > 0.5 ? 'resolved' : 'pending'),
                    sentiment: item.sentiment,
                    category: item.category,
                    user_id: AGENT_ID,
                    metadata: {},
                    created_at: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString()
                })
                .select('id')
                .single();

            if (convErr) throw convErr;

            // إضافة الرسائل
            const msgs = item.messages.map((m, i) => ({
                conversation_id: conv.id,
                sender_type: m.sender === 'customer' ? 'customer' : 'agent',
                sender_name: m.sender === 'customer' ? item.customer_name : 'موظف خدمة العملاء',
                content: m.content,
                sent_at: new Date(Date.now() - (item.messages.length - i) * 5 * 60 * 1000).toISOString()
            }));

            const { error: msgErr } = await supabase
                .from('conversation_messages')
                .insert(msgs);

            if (msgErr) throw msgErr;

            success++;
            console.log(`✅ [${item.category}] ${item.customer_name}`);
        } catch (err) {
            failed++;
            console.error(`❌ [${item.category}] ${item.customer_name}: ${err.message}`);
        }
    }

    console.log(`\n📊 النتيجة: ${success} نجحت | ${failed} فشلت`);
    console.log(`✨ تم! حدّث صفحة المحادثات لترى البيانات الجديدة.\n`);
    process.exit(0);
}

seed();
