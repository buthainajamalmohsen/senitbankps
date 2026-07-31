const https = require('https');

const CURRENCY_API_HOST = 'www.islamicbank.ps';
const CURRENCY_API_PATH = '/currency-api';
const CURRENCY_PAGE_URL = 'https://www.islamicbank.ps/ar/personal/electronic-services/currencyexchange';

// كلمات تدل أن العميل يسأل عن أسعار الصرف
const CURRENCY_KEYWORDS = [
    'سعر', 'اسعار', 'أسعار', 'صرف', 'عملة', 'عملات', 'دولار', 'يورو', 'دينار', 'شيكل', 'شيقل',
    'تحويل عملة', 'تصريف', 'سعر الدولار', 'سعر اليورو', 'سعر الدينار', 'usd', 'eur', 'jod', 'ils',
    'exchange', 'currency', 'rate'
];

function isCurrencyQuery(text) {
    const t = (text || '').toLowerCase();
    return CURRENCY_KEYWORDS.some(k => t.includes(k));
}

// مفردات كل عملة للتعرّف على ما يسأل عنه العميل تحديداً
const CURRENCY_TOKENS = {
    USD: ['دولار', 'دولر', 'dollar', 'usd', '$'],
    EUR: ['يورو', 'اورو', 'euro', 'eur', '€'],
    JOD: ['دينار', 'دنانير', 'jod', 'jd'],
    ILS: ['شيكل', 'شيقل', 'شواكل', 'ils', 'nis', 'شيكلز'],
};

function detectCurrencies(text) {
    const t = (text || '').toLowerCase();
    const found = [];
    for (const [code, toks] of Object.entries(CURRENCY_TOKENS)) {
        if (toks.some(k => t.includes(k))) found.push(code);
    }
    return found;
}

/**
 * يختار الأسعار المرتبطة بالعملة/الزوج الذي سأل عنه العميل تحديداً.
 * - عملتان (دولار لشيكل) → الزوج المطابق فقط.
 * - عملة واحدة (دولار) → كل الأزواج اللي فيها هالعملة.
 * - بدون تحديد → كل الأسعار.
 */
function selectRelevantRates(text, rates) {
    if (!rates) return rates;
    const found = detectCurrencies(text);
    if (found.length === 0) return rates;

    if (found.length >= 2) {
        const exact = rates.filter(r => {
            const [a, b] = r.pair.split('_');
            return found.includes(a) && found.includes(b);
        });
        if (exact.length) return exact;
    }

    const involving = rates.filter(r => {
        const [a, b] = r.pair.split('_');
        return found.includes(a) || found.includes(b);
    });
    return involving.length ? involving : rates;
}

// فكّ ترميز اليونيكود المزدوج (\uXXXX) الذي يرجعه الـ API في حقل Label
function decodeLabel(s) {
    if (!s) return s;
    return s.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

// أسماء احتياطية في حال غاب Label
const FALLBACK_LABELS = {
    USD_ILS: 'دولار/شيكل',
    USD_JOD: 'دولار/دينار',
    JOD_ILS: 'دينار أردني/شيكل',
    EUR_ILS: 'يورو/شيكل',
};

// كاش بسيط (60 ثانية) لتفادي إرهاق الـ API عند تتابع الرسائل
let cache = { data: null, at: 0 };

/**
 * يجلب أسعار الصرف الحيّة من موقع البنك.
 * @returns {Promise<Array<{pair, label, buy, sell, buyOnline, sellOnline}>|null>}
 */
async function fetchRates() {
    if (cache.data && Date.now() - cache.at < 60 * 1000) return cache.data;

    try {
        // نستخدم Node.js native https بدل axios لتجاوز مشكلة invalid header من سيرفر البنك
        const raw = await new Promise((resolve, reject) => {
            const req = https.get(
                { hostname: CURRENCY_API_HOST, path: CURRENCY_API_PATH, rejectUnauthorized: false, insecureHTTPParser: true,
                  headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json',
                             'Referer': 'https://www.islamicbank.ps/ar/personal/electronic-services/currencyexchange' } },
                (res) => {
                    let buf = '';
                    res.on('data', c => buf += c);
                    res.on('end', () => resolve(buf));
                }
            );
            req.on('error', reject);
            req.setTimeout(10000, () => { req.destroy(); reject(new Error('timeout')); });
        });

        const data = JSON.parse(raw);
        if (!data || typeof data !== 'object') return null;

        const rates = Object.entries(data).map(([pair, v]) => ({
            pair,
            label: decodeLabel(v.Label) || FALLBACK_LABELS[pair] || pair,
            buy: v.Buy,
            sell: v.Sell,
            buyOnline: v.Buy_Spec,
            sellOnline: v.Sell_Spec,
        }));

        cache = { data: rates, at: Date.now() };
        return rates;
    } catch (e) {
        console.error('❌ [Currency] Fetch failed:', e.message);
        return cache.data || null;
    }
}

// تحويل الأرقام العربية إلى لاتينية
function normalizeDigits(s) {
    const map = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
    return (s || '').replace(/[٠-٩]/g, d => map[d]);
}

// أرقام عربية محكية شائعة بالمبالغ ("خمسة تلاف دينار") بدل الأرقام الرقمية
const UNIT_WORDS = {
    'واحد': 1, 'وحدة': 1,
    'اثنين': 2, 'اثنتين': 2, 'تنين': 2, 'اتنين': 2,
    'ثلاثة': 3, 'تلاتة': 3, 'ثلاث': 3, 'تلات': 3,
    'أربعة': 4, 'اربعة': 4, 'أربع': 4, 'اربع': 4,
    'خمسة': 5, 'خمس': 5,
    'ستة': 6, 'سته': 6, 'ست': 6,
    'سبعة': 7, 'سبع': 7,
    'ثمانية': 8, 'تمانية': 8, 'ثمان': 8, 'تمان': 8,
    'تسعة': 9, 'تسع': 9,
    'عشرة': 10, 'عشر': 10,
};
const MULTIPLIER_WORDS = {
    'مية': 100, 'مئة': 100, 'مائة': 100,
    'الف': 1000, 'ألف': 1000, 'الاف': 1000, 'آلاف': 1000, 'تلاف': 1000,
    'مليون': 1000000,
};

/** يفكّ مبلغاً مكتوباً كلمات ("خمسة تلاف" → 5000) عند غياب أرقام رقمية بالنص. */
function parseArabicWordAmount(text) {
    const words = (text || '').replace(/[،.,؟!]/g, ' ').split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length; i++) {
        if (MULTIPLIER_WORDS[words[i]]) {
            const unit = UNIT_WORDS[words[i - 1]] || 1;
            return unit * MULTIPLIER_WORDS[words[i]];
        }
    }
    for (const w of words) {
        if (UNIT_WORDS[w]) return UNIT_WORDS[w];
    }
    return null;
}

/**
 * يحلّل طلب تحويل مبلغ: "100 دولار كم شيكل" → { amount, from, to }.
 * أول عملة = المصدر، الثانية = الهدف. لو عملة واحدة فالهدف الافتراضي شيكل (أو دولار لو المصدر شيكل).
 */
function parseConversion(text) {
    const t = normalizeDigits(text || '');
    const numMatch = t.match(/\d+(?:[.,]\d+)?/);
    const amount = numMatch ? parseFloat(numMatch[0].replace(',', '.')) : parseArabicWordAmount(t);
    if (!amount || amount <= 0) return null;

    const positions = [];
    for (const [code, toks] of Object.entries(CURRENCY_TOKENS)) {
        let best = -1;
        for (const tok of toks) {
            const idx = t.toLowerCase().indexOf(tok);
            if (idx >= 0 && (best === -1 || idx < best)) best = idx;
        }
        if (best >= 0) positions.push({ code, idx: best });
    }
    if (positions.length === 0) return null;
    positions.sort((a, b) => a.idx - b.idx);

    const from = positions[0].code;
    const to = positions[1]?.code || (from === 'ILS' ? 'USD' : 'ILS');
    if (from === to) return null;
    return { amount, from, to };
}

/**
 * يحسب التحويل بالاعتماد على أسعار البنك:
 * - تحويل FROM→TO وزوج البنك = FROM_TO → العميل يبيع FROM للبنك (سعر الشراء).
 * - الاتجاه المعاكس (الزوج = TO_FROM) → العميل يشتري TO من البنك (سعر البيع).
 */
function convertAmount({ amount, from, to }, rates) {
    if (!rates) return null;
    const direct = rates.find(r => r.pair === `${from}_${to}`);
    if (direct) return { result: amount * direct.buy, rate: direct.buy, label: direct.label };
    const reverse = rates.find(r => r.pair === `${to}_${from}`);
    if (reverse) return { result: amount / reverse.sell, rate: reverse.sell, label: reverse.label };

    // لا يوجد زوج مباشر عند البنك (مثلاً يورو↔دولار) — نحوّل عبر الشيكل كعملة وسيطة،
    // لأنها موجودة بكل أزواج البنك المنشورة تقريباً (USD_ILS، JOD_ILS، EUR_ILS...).
    if (from !== 'ILS' && to !== 'ILS') {
        const leg1 = convertAmount({ amount, from, to: 'ILS' }, rates);
        if (!leg1) return null;
        const leg2 = convertAmount({ amount: leg1.result, from: 'ILS', to }, rates);
        if (!leg2) return null;
        return { result: leg2.result, rate: leg2.result / amount, viaBridge: 'ILS' };
    }
    return null;
}

const CUR_NAMES = { USD: 'دولار', EUR: 'يورو', JOD: 'دينار', ILS: 'شيكل' };
const CUR_NAMES_EN = { USD: 'USD', EUR: 'EUR', JOD: 'JOD', ILS: 'ILS' };

/** يحاول الرد على طلب تحويل مبلغ؛ يرجّع نص الرد أو null إن لم يكن طلب تحويل. */
function tryConversionMessage(text, rates, lang = 'ar') {
    const parsed = parseConversion(text);
    if (!parsed) return null;
    const calc = convertAmount(parsed, rates);
    const names = lang === 'en' ? CUR_NAMES_EN : CUR_NAMES;
    const fromName = names[parsed.from] || parsed.from;
    const toName = names[parsed.to] || parsed.to;

    if (!calc) {
        return lang === 'en'
            ? `Sorry, I don't have a conversion rate between ${fromName} and ${toName}. A specialist can help you with the transaction 🙏`
            : `للأسف ما عندي سعر تحويل بين ${fromName} و${toName}. موظف مختص بيقدر يساعدك بالعملية 🙏`;
    }
    const result = calc.result >= 1 ? calc.result.toFixed(2) : calc.result.toFixed(4);
    // تحويل عبر الشيكل (لا يوجد زوج مباشر عند البنك) — نُفصح عن ذلك بدل عرضه كسعر مباشر،
    // لأنه محسوب من قفزتين (دخول وخروج من الشيكل) وليس سعراً منشوراً من البنك مباشرة.
    const bridgeNote = calc.viaBridge
        ? (lang === 'en' ? ` (converted via ${names[calc.viaBridge] || calc.viaBridge}, no direct rate)` : ` (بالتحويل عبر ${names[calc.viaBridge] || calc.viaBridge}، ما في سعر مباشر بينهما)`)
        : '';
    return lang === 'en'
        ? `💱 ${parsed.amount} ${fromName} ≈ ${result} ${toName}${bridgeNote}\n(based on the bank's current rate: ${calc.rate.toFixed(4)})\n\nThis is approximate and subject to change; the final amount is set at the time of the transaction. A specialist can assist with any exchange 🌟`
        : `💱 ${parsed.amount} ${fromName} ≈ ${result} ${toName}${bridgeNote}\n(حسب سعر البنك الحالي: ${calc.rate.toFixed(4)})\n\nالقيمة تقريبية وقابلة للتغيير، والمبلغ النهائي يتحدّد وقت العملية. لأي تصريف يساعدك موظف مختص 🌟`;
}

/** يبني رسالة مرتّبة بكل الأسعار (عربي/إنجليزي). */
function formatRatesMessage(rates, lang = 'ar') {
    if (!rates || rates.length === 0) return null;
    if (lang === 'en') {
        const lines = rates.map(r => `• ${r.pair.replace('_', '/')}: Buy ${r.buy} — Sell ${r.sell}`);
        return `💱 Currency exchange rates at Palestine Islamic Bank (live now):\n\n${lines.join('\n')}\n\nRates are subject to change and may differ slightly via electronic channels. For larger exchanges a specialist can assist you 🌟`;
    }
    const lines = rates.map(r => `• ${r.label}: شراء ${r.buy} — بيع ${r.sell}`);
    return `💱 أسعار صرف العملات لدى البنك الإسلامي الفلسطيني (محدّثة الآن):\n\n${lines.join('\n')}\n\nللتفاصيل الكاملة والأسعار عبر القنوات الإلكترونية: ${CURRENCY_PAGE_URL}\n\nالأسعار قابلة للتغيير، والمبلغ النهائي يتحدّد وقت العملية 🌟`;
}

module.exports = { isCurrencyQuery, fetchRates, formatRatesMessage, selectRelevantRates, tryConversionMessage };
