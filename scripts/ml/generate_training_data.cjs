/**
 * توليد داتاسيت تدريب لمصنّف الفئات البنكية (AraBERT fine-tuning).
 *
 * الداتاسيت القديم (PIB_WhatsApp_Dataset.csv) غير قابل للتعلم: 8 نصوص فريدة فقط
 * مكررة تحت كل الفئات، لذلك علق التدريب على خسارة التخمين العشوائي ln(6).
 * هنا نولّد رسائل واقعية متنوعة باللهجة الفلسطينية لكل فئة من فئات النظام
 * عبر طبقة مزوّدات الـ AI الموجودة (Groq ثم OpenRouter) — أسلوب distillation.
 *
 * التشغيل (من مجلد server حتى يلاقي ملف البيئة): node ../generate_training_data.js
 * الناتج: pib_training_data_v2.csv بعمودين text,label — الفئات مطابقة حرفياً لفئات النظام.
 */
const fs = require('fs');
const path = require('path');
const aiService = require(path.join(__dirname, 'server', 'services', 'aiService'));

// نفس فئات النظام (VALID_CATEGORIES في aiService) حتى يشتغل الموديل مع الداشبورد بلا ترجمة
const CATEGORIES = {
    'مشاكل التطبيق': 'مشاكل تطبيق البنك على الموبايل: ما بفتح، بعلق، بطلع خطأ، مشكلة تسجيل دخول، مشكلة بعد التحديث',
    'تأخر التحويلات': 'حوالة محلية أو خارجية متأخرة أو ما وصلت، استفسار عن مصير حوالة',
    'استفسارات الرصيد': 'سؤال عن الرصيد أو كشف الحساب أو حركات الحساب',
    'إعادة تعيين كلمة المرور': 'نسيان أو تغيير كلمة المرور أو الرقم السري للتطبيق أو البطاقة',
    'مشاكل البطاقة': 'بطاقة لا تعمل، مسروقة أو مفقودة، طلب إيقاف أو تفعيل أو تجديد بطاقة',
    'رسوم غير متوقعة': 'خصم أو عمولة أو استقطاع غير مفهوم من الحساب، استفسار غاضب عن رسوم',
    'تحديث البيانات': 'طلب تغيير رقم الجوال أو العنوان أو تجديد وتحديث بيانات الحساب',
    'ATM': 'مشاكل الصراف الآلي: بلع البطاقة، ما طلعت الفلوس، خصم بدون صرف، صراف معطل',
    'خدمات إلكترونية': 'الخدمات الإلكترونية والبنك الإلكتروني: تفعيل خدمة الرسائل، الاشتراك بالخدمات الأونلاين، الموقع الإلكتروني',
    'شكاوى': 'شكوى عامة عن سوء الخدمة أو موظف أو فرع أو طول الانتظار (بدون مشكلة تقنية محددة)',
    'احتيال': 'بلاغ عن نصب أو احتيال أو رسالة/مكالمة مشبوهة أو سحب غير مصرّح به من الحساب',
    'شركات': 'استفسارات حسابات الشركات والتجار: فتح حساب شركة، رواتب موظفين، خدمات تجارية',
    'استفسارات عامة': 'أسئلة عامة: دوام الفروع ومواقعها، شروط فتح حساب، أسعار العملات، منتجات البنك',
    'عبث': 'رسائل بلا قصد بنكي: خربشة كيبورد، نكت وألغاز، سخرية، كلام عشوائي، محاولات تلاعب بالبوت'
};

// ثلاث زوايا توليد لكل فئة حتى تطلع الصياغات متنوعة فعلاً
const ANGLES = [
    'صيغة استفسار أو طلب عادي، بأطوال متفاوتة من 3 إلى 15 كلمة',
    'صيغة منزعجة أو مستعجلة (بدون شتائم)، بعضها بأخطاء إملائية شائعة وبدون علامات ترقيم',
    'صيغة قصيرة جداً ومقتضبة (2 إلى 6 كلمات) كما يكتب الناس على واتساب بعجلة'
];

const PER_CALL = 30;

function buildPrompt(cat, desc, angle) {
    return `أنت مولّد بيانات تدريب لنموذج تصنيف رسائل عملاء بنك فلسطيني على واتساب.

ولّد ${PER_CALL} رسالة واقعية ومختلفة تماماً عن بعضها كما يكتبها عملاء فلسطينيون حقيقيون، عن هذه الفئة فقط:
الفئة: "${cat}" — ${desc}

أسلوب الرسائل المطلوب: ${angle}.

شروط إلزامية:
- لهجة فلسطينية عامية في أغلب الرسائل، وبعضها بفصحى بسيطة.
- كل رسالة مختلفة جوهرياً عن الأخرى في الصياغة والتفاصيل (نوّع: أسماء خدمات، مبالغ، مدد زمنية، فروع).
- لا تذكر أرقام هواتف أو أسماء أشخاص حقيقية.
- الرسالة يجب أن تدل بوضوح على فئتها "${cat}" ولا تصلح لفئة أخرى.

أجب بمصفوفة JSON فقط دون أي شرح: ["رسالة 1", "رسالة 2", ...]`;
}

// خربشة كيبورد مولّدة برمجياً — الـ LLM ما بجيد توليدها، وهي جزء أساسي من فئة «عبث»
function randomGibberish(n) {
    const ar = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
    const out = [];
    for (let i = 0; i < n; i++) {
        const len = 4 + Math.floor(Math.random() * 14);
        let s = '';
        for (let j = 0; j < len; j++) {
            s += ar[Math.floor(Math.random() * ar.length)];
            if (Math.random() < 0.15) s += ' ';
            if (Math.random() < 0.1) s += Math.floor(Math.random() * 10);
        }
        out.push(s.trim());
    }
    return out;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
    const rows = []; // { text, label }
    const seen = new Set(); // إزالة التكرار عبر كل الفئات — النص المكرر هو بالضبط ما أفسد الداتاسيت القديم

    const normalize = t => t.replace(/[\s‏‎]+/g, ' ').replace(/[.،!؟?]+$/g, '').trim();

    for (const [cat, desc] of Object.entries(CATEGORIES)) {
        let added = 0;
        for (const angle of ANGLES) {
            for (let attempt = 0; attempt < 2; attempt++) {
                try {
                    const raw = await aiService.generateRawCompletion(buildPrompt(cat, desc, angle));
                    const m = (raw || '').match(/\[[\s\S]*\]/);
                    if (!m) throw new Error('no JSON array in response');
                    const arr = JSON.parse(m[0]);
                    for (const msg of arr) {
                        const text = normalize(String(msg || ''));
                        const key = text.toLowerCase();
                        if (text.length < 4 || text.length > 300 || seen.has(key)) continue;
                        seen.add(key);
                        rows.push({ text, label: cat });
                        added++;
                    }
                    break; // نجحت الزاوية — انتقل للتالية
                } catch (e) {
                    console.warn(`⚠️ ${cat} / angle failed (attempt ${attempt + 1}): ${e.message}`);
                    await sleep(3000);
                }
            }
            await sleep(1200); // احترام حدود المعدل المجانية
        }
        console.log(`✅ ${cat}: ${added} messages`);
    }

    // خربشة برمجية لفئة عبث
    for (const g of randomGibberish(40)) {
        const key = g.toLowerCase();
        if (!seen.has(key)) { seen.add(key); rows.push({ text: g, label: 'عبث' }); }
    }

    // CSV مع اقتباس سليم للفواصل وعلامات الاقتباس
    const esc = s => `"${s.replace(/"/g, '""')}"`;
    const csv = 'text,label\n' + rows.map(r => `${esc(r.text)},${esc(r.label)}`).join('\n');
    const outPath = path.join(__dirname, 'pib_training_data_v2.csv');
    fs.writeFileSync(outPath, '﻿' + csv, 'utf8');

    const byLabel = {};
    rows.forEach(r => { byLabel[r.label] = (byLabel[r.label] || 0) + 1; });
    console.log(`\n📦 Saved ${rows.length} samples to ${outPath}`);
    console.log(JSON.stringify(byLabel, null, 1));
    process.exit(0);
})().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
