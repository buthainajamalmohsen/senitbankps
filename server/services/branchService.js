const axios = require('axios');
const cheerio = require('cheerio');

const BRANCHES_URL = 'https://www.islamicbank.ps/locations';
const CACHE_TTL_MS = 60 * 60 * 1000; // ساعة واحدة

let cache = { data: null, fetchedAt: 0 };

// إشارات قاطعة على سؤال فرع/مكتب/صراف البنك — تكفي وحدها لتفعيل الرد
const STRONG_BRANCH_KEYWORDS = [
    'فرع', 'فروع', 'branch', 'branches', 'صراف', 'صرّاف', 'صرافات', 'atm', 'locations',
];

// كلمات موقعية عامة — تُحتسب فقط إذا رافقها سياق بنكي (تفادي أسئلة خارج البنك:
// "وين أحسن محل بيتزا برام الله" كانت تُطابق «وين/محل/رام الله» وتُرجِع الفروع بالخطأ)
const LOCATION_HINTS = [
    'وين', 'أين', 'اين', 'عنوان', 'موقع', 'مكان', 'مكتب', 'محل', 'قريب', 'أقرب', 'اقرب',
    'بيت لحم', 'رام الله', 'رامالله', 'البيرة', 'البيره', 'نابلس', 'الخليل', 'طولكرم',
    'جنين', 'أريحا', 'اريحا', 'القدس', 'أبوديس', 'قلقيلية', 'سلفيت', 'طوباس', 'غزة', 'غزه',
    'الشمال', 'الجنوب', 'المنطقة', 'أوقات', 'دوام', 'ساعات العمل', 'مفتوح', 'متى يفتح',
];

// كلمات تدل أن السؤال عن البنك تحديداً (سياق يشرعن الكلمات الموقعية العامة)
// ملاحظة: تعمّدنا استبعاد 'حساب' — كلمة عامة جداً تظهر بأي شكوى بنكية (تحويل، رصيد، بطاقة...)
// وكانت تُطابَق كسياق بنكي مع أي كلمة موقعية عامة زي «وين»، فسؤال شكوى مثل «وين المبلغ يلي
// حولته لحسابي؟» كان يُصنَّف غلط سؤال فروع ويرجع قائمة عناوين بدل معالجة الشكوى الفعلية.
const BANK_CONTEXT = [
    'بنك', 'البنك', 'إسلامي', 'اسلامي', 'مصرف', 'عندكم', 'عندكن', 'الكم', 'لكم',
    'صراف', 'atm', 'فرع', 'فروع', 'مكتبكم', 'فرعكم', 'بنككم',
];

// كلمات تدل أن السؤال عن تتبّع حوالة/مبلغ (شكوى تأخر تحويل) — لا علاقة لها بموقع فرع
// حتى لو ورد فيها «وين» أو «بنك»، فيجب ألا تُصنَّف أبداً كسؤال فروع
const TRANSFER_TRACKING_HINTS = [
    'حولت', 'حوالة', 'حواله', 'تحويل', 'المبلغ', 'مبلغ', 'ترانسفير', 'وصل الفلوس', 'وصلت الفلوس',
];

// مدن ومناطق للفلترة
const CITY_PATTERNS = [
    { ar: 'رام الله', keys: ['رام الله', 'رامالله', 'البيرة', 'البيره'] },
    { ar: 'نابلس', keys: ['نابلس', 'شكيم'] },
    { ar: 'الخليل', keys: ['الخليل', 'حبرون'] },
    { ar: 'بيت لحم', keys: ['بيت لحم', 'بيت لحم'] },
    { ar: 'جنين', keys: ['جنين'] },
    { ar: 'طولكرم', keys: ['طولكرم', 'طول كرم'] },
    { ar: 'قلقيلية', keys: ['قلقيلية'] },
    { ar: 'أريحا', keys: ['أريحا', 'اريحا'] },
    { ar: 'طوباس', keys: ['طوباس'] },
    { ar: 'سلفيت', keys: ['سلفيت'] },
    { ar: 'القدس', keys: ['القدس', 'أبوديس', 'ابوديس', 'العيزرية', 'أبو ديس'] },
    { ar: 'غزة', keys: ['غزة', 'غزه'] },
];

function isBranchQuery(text) {
    const t = (text || '').toLowerCase();
    // شكوى تتبّع حوالة/مبلغ لا تُعتبر أبداً سؤال فروع، حتى لو ذكرت «بنك» أو «وين»
    if (TRANSFER_TRACKING_HINTS.some(k => t.includes(k))) return false;
    // إشارة قاطعة (فرع/صراف/atm...) → سؤال فروع أكيد
    if (STRONG_BRANCH_KEYWORDS.some(k => t.includes(k))) return true;
    // كلمة موقعية عامة (وين/محل/اسم مدينة) لا تكفي وحدها — لازم سياق بنكي معها
    const hasLocation = LOCATION_HINTS.some(k => t.includes(k));
    const hasBankCtx = BANK_CONTEXT.some(k => t.includes(k));
    return hasLocation && hasBankCtx;
}

function detectCity(text) {
    const t = (text || '').toLowerCase();
    for (const city of CITY_PATTERNS) {
        if (city.keys.some(k => t.includes(k.toLowerCase()))) return city.ar;
    }
    return null;
}

// يرجّع كل مفاتيح المدينة المطابقة للنص (للفلترة المرنة على المحافظة/العنوان)
function cityKeys(cityAr) {
    const city = CITY_PATTERNS.find(c => c.ar === cityAr);
    return city ? city.keys.map(k => k.toLowerCase()) : [cityAr.toLowerCase()];
}

// هل الموقع صراف آلي (ATM) مش فرع/مكتب؟
function isAtm(name) {
    return /صراف|atm/i.test(name || '');
}

// هل السؤال عن الصرافات الآلية تحديداً (لا الفروع/المكاتب)؟ — يحدد أي قائمة نعرض أولاً
function isAtmQuery(text) {
    return /صراف|صرّاف|atm/i.test(text || '');
}

// هل السؤال عن أوقات الدوام تحديداً؟ — يضيف ملاحظة بالرد العام (بلا مدينة) بدل تجاهلها
function isHoursQuery(text) {
    return /أوقات|دوام|ساعات العمل|متى يفتح|متى تفتح|وقت العمل/i.test(text || '');
}

async function fetchBranches() {
    if (cache.data && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
        return cache.data;
    }

    try {
        const { data: html } = await axios.get(BRANCHES_URL, {
            timeout: 15000,
            insecureHTTPParser: true,
            headers: { 'User-Agent': 'SenitBankPS-Bot/1.0' }
        });

        const $ = cheerio.load(html);
        $('script, style, nav, header, footer, noscript').remove();

        const branches = [];

        // محاولة 1: صفحة الفروع جدول HTML (الاسم | المحافظة | العنوان | دوام السبت)
        $('tr').each((_, el) => {
            const cells = $(el).find('td').map((i, c) => $(c).text().replace(/\s+/g, ' ').trim()).get();
            if (cells.length < 3) return;                 // صف غير مكتمل
            const [name, governorate, address, hours] = cells;
            if (!name || name === 'الاسم') return;         // صف الترويسة
            branches.push({ name, governorate, address, hours: hours || '' });
        });

        // محاولة 2: بطاقات فروع (احتياطي إذا تغيّر شكل الصفحة لبطاقات)
        if (branches.length === 0) {
            $('[class*="location"], [class*="branch"], [class*="office"], [class*="card"]').each((_, el) => {
                const name = $(el).find('h2, h3, h4, [class*="title"], [class*="name"]').first().text().trim();
                const address = $(el).find('[class*="address"], [class*="addr"], p').first().text().trim();
                const hours = $(el).find('[class*="hour"], [class*="time"], [class*="work"]').first().text().trim();
                if (name && name.length > 2) {
                    branches.push({ name, governorate: '', address, hours });
                }
            });
        }

        // محاولة 3: قراءة النص الكامل للصفحة إذا لم تُعطِ الطرق السابقة نتيجة
        if (branches.length === 0) {
            const rawText = $('main, body').text().replace(/\s+/g, ' ').trim();
            cache = { data: { branches: [], rawText }, fetchedAt: Date.now() };
            return cache.data;
        }

        cache = { data: { branches, rawText: null }, fetchedAt: Date.now() };
        return cache.data;
    } catch (err) {
        console.error('❌ [BranchService] Failed to fetch:', err.message);
        return null;
    }
}

async function formatBranchMessage(text, lang = 'ar') {
    const result = await fetchBranches();
    if (!result) return null;

    const city = detectCity(text);

    // إذا عندنا بيانات منظّمة
    if (result.branches && result.branches.length > 0) {
        // فلترة حسب المحافظة/العنوان باستخدام كل مفاتيح المدينة
        if (city) {
            const keys = cityKeys(city);
            const match = (v) => keys.some(k => (v || '').toLowerCase().includes(k));
            const filtered = result.branches.filter(b =>
                // إذا المحافظة متوفرة نطابق عليها حصراً (العنوان بيضلل: "طولكرم - شارع نابلس")
                b.governorate ? match(b.governorate) : (match(b.address) || match(b.name))
            );

            // لا يوجد فروع في هذه المنطقة → لا نعرض فروع مناطق ثانية
            if (filtered.length === 0) {
                return `ما لقيت فروع للبنك الإسلامي الفلسطيني في ${city} حسب المعلومات المتوفرة.\n\n` +
                    `تقدري تشوفي القائمة الكاملة للفروع من هون: https://www.islamicbank.ps/locations`;
            }

            const offices = filtered.filter(b => !isAtm(b.name));
            const atms = filtered.filter(b => isAtm(b.name));
            // لو سأل عن الصراف الآلي تحديداً، اعرضي قائمة الصرافات (مش الفروع) —
            // كانت تُعرض الفروع دائماً حتى لو السؤال عن الصراف تحديداً، فيوصل العميل
            // عنوان فرع بدل عنوان الصراف الآلي يلي طلبه فعلياً.
            const wantsAtm = isAtmQuery(text);
            const display = wantsAtm
                ? (atms.length > 0 ? atms : offices)
                : (offices.length > 0 ? offices : filtered);

            const lines = display.map(b => {
                let line = `• *${b.name}*`;
                if (b.address) line += `\n  📍 ${b.address}`;
                if (b.hours) line += `\n  🕐 ${b.hours}`;
                return line;
            }).join('\n\n');

            const countTxt = offices.length > 0
                ? `في ${city} يوجد ${offices.length} فرع/مكتب` +
                  (atms.length > 0 ? ` و${atms.length} صراف آلي` : '') + ':'
                : `فروع ${city}:`;

            return `${countTxt}\n\n${lines}\n\nلقائمة الفروع الكاملة: https://www.islamicbank.ps/locations`;
        }

        // ما في مدينة محددة بالسؤال → نطلب تحديد المنطقة بدل دمب كل الفروع
        // أوقات الدوام الأسبوعية ثابتة لكل الفروع؛ يلي بيختلف هو دوام السبت تحديداً (حسب كل فرع)
        const hoursPrefix = isHoursQuery(text)
            ? 'أوقات الدوام الرسمية: الأحد للأربعاء 8:30 صباحاً - 2:30 ظهراً، والخميس 8:30 صباحاً - 1:30 ظهراً (الجمعة والسبت مغلق، عدا بعض الفروع). '
            : '';
        return 'للبنك الإسلامي الفلسطيني فروع في معظم المحافظات (جنين، طولكرم، نابلس، رام الله، الخليل، بيت لحم، أريحا، القدس، قلقيلية، سلفيت، طوباس، غزة).\n\n' +
            `${hoursPrefix}حددي لي المدينة أو المنطقة يلي بدك ياها وأعرضلك فروعها${hoursPrefix ? '' : ' وأوقات دوامها'} 🙏\n\n` +
            'أو شوفي القائمة الكاملة: https://www.islamicbank.ps/locations';
    }

    // إذا عندنا نص خام فقط → نرجع رابط الموقع (بدون دمب نص غير مفلتر)
    if (result.rawText) {
        return 'تقدري تشوفي فروع البنك الإسلامي الفلسطيني وعناوينها من القائمة الرسمية هون:\n' +
            'https://www.islamicbank.ps/locations';
    }

    return null;
}

module.exports = { isBranchQuery, formatBranchMessage, detectCity };
