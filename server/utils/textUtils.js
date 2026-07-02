/**
 * أدوات لكشف المدخلات المشكِلة (edge cases) قبل ما يحاول البوت يفهمها.
 */

/** نص بلا أي حروف (إيموجي/علامات/أرقام فقط) → إشارة منخفضة. */
function isLowSignal(text) {
    const t = (text || '').trim();
    if (!t) return true;
    // حروف فعلية فقط (نطاق ء-ي العربي يستثني علامات مثل ؟ ، ؛) + اللاتينية
    const letters = t.replace(/[^ء-يa-zA-Z]/g, '');
    return letters.length === 0;
}

/**
 * كشف الكلام العشوائي (دق كيبورد / خلط أرقام وحروف بلا معنى).
 * أمثلة: "تنبتثيسخلالثبتشست"، "24567عغتةرؤى"، "324قثيسبيسخى076غف9054".
 */
function isGibberish(text) {
    const t = (text || '').trim();
    if (!t || isLowSignal(t)) return false; // الفراغ/الإيموجي يُعالج كـ low-signal

    const cleaned = t.replace(/[^؀-ۿa-zA-Z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleaned) return false;
    const tokens = cleaned.split(' ');

    // (1) خلط أرقام وحروف داخل نفس الكلمة (طول ≥ 6) → شبه مؤكّد عشوائي
    if (tokens.some(tok => /[؀-ۿ]/.test(tok) && /[0-9]/.test(tok) && tok.length >= 6)) return true;

    // (2) كلمة عربية طويلة جداً بلا مسافات (أطول كلمة عربية واقعية ~13 حرف)
    if (tokens.some(tok => /^[؀-ۿ]+$/.test(tok) && tok.length >= 16)) return true;

    // (3) إنجليزي بلا حروف علة (asdfghjkl) — دق كيبورد
    if (tokens.some(tok => /^[a-z]{8,}$/i.test(tok) && !/[aeiou]/i.test(tok))) return true;

    return false;
}

/** يكتشف لغة الرسالة: 'en' إذا غلب الحرف اللاتيني، وإلا 'ar'. */
function detectLang(text) {
    const t = text || '';
    const ar = (t.match(/[ء-ي]/g) || []).length;
    const en = (t.match(/[a-zA-Z]/g) || []).length;
    return en > ar ? 'en' : 'ar';
}

/** يقصّ نصاً طويلاً جداً لتجنّب تجاوز حدود الـ LLM. */
function truncate(text, max = 1200) {
    const t = text || '';
    return t.length > max ? t.slice(0, max) + ' …' : t;
}

module.exports = { isLowSignal, isGibberish, truncate, detectLang };
