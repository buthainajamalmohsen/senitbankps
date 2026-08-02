const RESPONSE_CODES = require('../data/atmResponseCodes');

// نبحث عن رقم قريب من كلمة مفتاحية تدل إنه "كود استجابة" (لا نأخذ أي رقم رقمين لحاله —
// ده بيلتقط مبالغ مالية غلط، لازم سياق واضح حواليه من نص الإيصال/الشاشة).
const CODE_KEYWORD_PATTERN = /(response\s*code|resp\.?\s*code|reason\s*code|error\s*code|r\/?c\b|كود\s*الاستجابة|كود\s*الخطأ|رمز\s*الخطأ|رمز\s*الاستجابة|كود)\s*[:#\-]?\s*(\d{1,3})\b/i;

/**
 * يفحص نص مفرَّغ من صورة (إيصال صراف/نقطة بيع) عن كود استجابة ISO 8583 معروف.
 * يرجع الكود بصيغة رقمين ("05", "51"...) إذا وُجد ومطابق لجدولنا، وإلا null.
 */
function detectResponseCode(text) {
    if (!text) return null;
    const match = text.match(CODE_KEYWORD_PATTERN);
    if (!match) return null;

    let code = match[2].replace(/^0+(?=\d)/, '').padStart(2, '0');
    return RESPONSE_CODES[code] ? code : null;
}

/** يبني رد العميل الجاهز لكود معروف. */
function formatResponseCodeReply(code) {
    const entry = RESPONSE_CODES[code];
    if (!entry) return null;
    return `رصدت كود استجابة رقم ${code} بالصورة — ${entry.title}.\n\n${entry.explanation}\n\n${entry.advice}`;
}

module.exports = { detectResponseCode, formatResponseCodeReply, RESPONSE_CODES };
