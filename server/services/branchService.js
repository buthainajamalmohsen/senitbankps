const axios = require('axios');
const cheerio = require('cheerio');

const BRANCHES_URL = 'https://www.islamicbank.ps/locations';
const CACHE_TTL_MS = 60 * 60 * 1000; // ساعة واحدة

let cache = { data: null, fetchedAt: 0 };

const BRANCH_KEYWORDS = [
    'فرع', 'فروع', 'branch', 'مكتب', 'موقع', 'وين', 'أين', 'عنوان',
    'قريب', 'أقرب', 'locations', 'محل', 'مكان', 'بيت لحم', 'رام الله',
    'نابلس', 'الخليل', 'طولكرم', 'جنين', 'أريحا', 'القدس', 'أبوديس',
    'قلقيلية', 'سلفيت', 'طوباس', 'الشمال', 'الجنوب', 'المنطقة',
    'أوقات', 'دوام', 'ساعات العمل', 'مفتوح', 'متى يفتح'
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
    return BRANCH_KEYWORDS.some(k => t.includes(k));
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

        // محاولة 2: قراءة النص الكامل للصفحة إذا لم تُعطِ البطاقات نتيجة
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
        let filtered = result.branches;
        if (city) {
            filtered = result.branches.filter(b =>
                b.name?.includes(city) || b.address?.includes(city)
            );
            if (filtered.length === 0) filtered = result.branches;
        }

        const top = filtered.slice(0, 5);
        const lines = top.map(b => {
            let line = `• *${b.name}*`;
            if (b.address) line += `\n  📍 ${b.address}`;
            if (b.hours) line += `\n  🕐 ${b.hours}`;
            return line;
        }).join('\n\n');

        const intro = city
            ? `إليك الفروع القريبة من ${city}:\n\n`
            : 'إليك بعض فروع البنك الإسلامي الفلسطيني:\n\n';

        return intro + lines + '\n\nلقائمة الفروع الكاملة: https://www.islamicbank.ps/locations';
    }

    // إذا عندنا نص خام فقط → نرجع رابط الموقع + مقتطف نصي
    if (result.rawText) {
        const snippet = result.rawText.slice(0, 600);
        return `إليك معلومات الفروع المتاحة:\n\n${snippet}\n\n...\n\nللقائمة الكاملة: https://www.islamicbank.ps/locations`;
    }

    return null;
}

module.exports = { isBranchQuery, formatBranchMessage, detectCity };
