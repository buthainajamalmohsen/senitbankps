const axios = require('axios');
const cheerio = require('cheerio');
const crypto = require('crypto');
const dns = require('dns');
const net = require('net');
const { supabase } = require('../config');

/**
 * صفحات موقع البنك الإسلامي الفلسطيني التي نسحب منها المعرفة.
 * زِد/عدّل الروابط حسب الأقسام المهمة لخدمة العملاء.
 */
const BANK_PAGES = [
    { url: 'https://www.islamicbank.ps/ar', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/ar/personal/accounts', category: 'استفسارات الرصيد' },
    { url: 'https://www.islamicbank.ps/ar/personal/cards', category: 'مشاكل البطاقة' },
    { url: 'https://www.islamicbank.ps/ar/personal/electronic-services', category: 'خدمات إلكترونية' },
    { url: 'https://www.islamicbank.ps/ar/personal/services', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/ar/personal/services/transfers', category: 'تأخر التحويلات' },
    { url: 'https://www.islamicbank.ps/ar/personal/services/fees', category: 'رسوم غير متوقعة' },
    { url: 'https://www.islamicbank.ps/ar/personal/services/currency-exchange', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/ar/Bankingawareness', category: 'احتيال' },
    { url: 'https://www.islamicbank.ps/ar/Bankingawareness/FAQ', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/contact-us', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/locations', category: 'استفسارات عامة' },

    // الخدمات الإلكترونية بالتفصيل
    { url: 'https://www.islamicbank.ps/ar/personal/electronic-services/islamimobile', category: 'خدمات إلكترونية' },
    { url: 'https://www.islamicbank.ps/ar/personal/electronic-services/E-SADAD', category: 'خدمات إلكترونية' },

    // الحسابات والودائع
    { url: 'https://www.islamicbank.ps/ar/personal/accounts/saving', category: 'استفسارات الرصيد' },
    { url: 'https://www.islamicbank.ps/ar/personal/accounts/time-deposit', category: 'استفسارات الرصيد' },
    { url: 'https://www.islamicbank.ps/ar/personal/accounts/investment-deposit', category: 'استفسارات الرصيد' },

    // برامج التمويل
    { url: 'https://www.islamicbank.ps/ar/personal/finance', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/ar/personal/finance/EducationFinancing', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/ar/personal/finance/HealthcareFinancing', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/ar/personal/finance/cars', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/ar/personal/finance/real-estate', category: 'استفسارات عامة' },

    // الشركات
    { url: 'https://www.islamicbank.ps/ar/business', category: 'شركات' },

    // بطاقات — تفاصيل كل بطاقة على حدة (اكتُشفت 2026-08-25: صفحة القائمة العامة وحدها
    // كانت مسحوبة، بلا تفاصيل مزايا/خدمات كل بطاقة فرديّاً)
    { url: 'https://www.islamicbank.ps/ar/personal/cards/3DSecure', category: 'مشاكل البطاقة' },
    { url: 'https://www.islamicbank.ps/ar/personal/cards/contactless', category: 'مشاكل البطاقة' },
    { url: 'https://www.islamicbank.ps/ar/personal/cards/debit', category: 'مشاكل البطاقة' },
    { url: 'https://www.islamicbank.ps/ar/personal/cards/PaymentRing', category: 'مشاكل البطاقة' },
    { url: 'https://www.islamicbank.ps/ar/personal/cards/PCIDSS', category: 'مشاكل البطاقة' },
    { url: 'https://www.islamicbank.ps/ar/personal/cards/PIBprepaidcard', category: 'مشاكل البطاقة' },
    { url: 'https://www.islamicbank.ps/ar/personal/cards/PlatinumMastercard', category: 'مشاكل البطاقة' },
    { url: 'https://www.islamicbank.ps/ar/personal/cards/tayseer-card', category: 'مشاكل البطاقة' },
    { url: 'https://www.islamicbank.ps/ar/personal/cards/WorldeliteMastercard', category: 'مشاكل البطاقة' },
    { url: 'https://www.islamicbank.ps/ar/personal/cards/WorldMastercard', category: 'مشاكل البطاقة' },

    // حسابات — أنواع إضافية
    { url: 'https://www.islamicbank.ps/ar/personal/accounts/current', category: 'استفسارات الرصيد' },
    { url: 'https://www.islamicbank.ps/ar/personal/accounts/FinancialInclusionAccount', category: 'استفسارات الرصيد' },
    { url: 'https://www.islamicbank.ps/ar/personal/accounts/salary', category: 'استفسارات الرصيد' },

    // خدمات إلكترونية — تفاصيل إضافية
    { url: 'https://www.islamicbank.ps/ar/personal/electronic-services/atm', category: 'ATM' },
    { url: 'https://www.islamicbank.ps/ar/personal/electronic-services/cash-deposit', category: 'ATM' },
    { url: 'https://www.islamicbank.ps/ar/personal/electronic-services/Checkdeposit', category: 'ATM' },
    { url: 'https://www.islamicbank.ps/ar/personal/electronic-services/dcc', category: 'ATM' },
    { url: 'https://www.islamicbank.ps/ar/personal/electronic-services/currencyexchange', category: 'خدمات إلكترونية' },
    { url: 'https://www.islamicbank.ps/ar/personal/electronic-services/iDplus', category: 'خدمات إلكترونية' },
    { url: 'https://www.islamicbank.ps/ar/personal/electronic-services/IPPiBURAQ', category: 'خدمات إلكترونية' },
    { url: 'https://www.islamicbank.ps/ar/personal/electronic-services/islamionline', category: 'خدمات إلكترونية' },
    { url: 'https://www.islamicbank.ps/ar/personal/electronic-services/IslamiTalk', category: 'خدمات إلكترونية' },
    { url: 'https://www.islamicbank.ps/ar/personal/electronic-services/Quick', category: 'خدمات إلكترونية' },
    { url: 'https://www.islamicbank.ps/ar/personal/electronic-services/sms', category: 'خدمات إلكترونية' },

    // برامج تمويل — إضافية
    { url: 'https://www.islamicbank.ps/ar/personal/finance/about', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/ar/personal/finance/Carsinsurancefinance', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/ar/personal/finance/commodities', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/ar/personal/finance/istisna', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/ar/personal/finance/JerusalemProgram', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/ar/personal/finance/retirees', category: 'استفسارات عامة' },

    // خدمات أخرى للأفراد
    { url: 'https://www.islamicbank.ps/ar/personal/services/iban', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/ar/personal/services/safe-boxes', category: 'استفسارات عامة' },
    { url: 'https://www.islamicbank.ps/ar/personal/services/western-union', category: 'استفسارات عامة' },

    // قسم الشركات — كامل (اكتُشف 2026-08-25، لم يكن مسحوباً إطلاقاً عدا الصفحة الرئيسية)
    { url: 'https://www.islamicbank.ps/ar/business/accounts', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/accounts/corporate', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/accounts/time-deposit', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/cards', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/cards/3DSecure', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/cards/contactless', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/cards/debit', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/cards/Depositcard', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/cards/PCIDSS', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/cards/PIBprepaidcard', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/cards/PlatinumMastercard', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/cards/WorldeliteMastercard', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/cards/WorldMastercard', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/electronic-services', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/electronic-services/atm', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/electronic-services/cash-deposit', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/electronic-services/Checkdeposit', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/electronic-services/currencyexchange', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/electronic-services/dcc', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/electronic-services/E-SADAD', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/electronic-services/IPPiBURAQ', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/electronic-services/islamimobile', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/electronic-services/islamionline', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/electronic-services/IslamiTalk', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/electronic-services/sms', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/finance', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/finance/about', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/finance/direct', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/finance/indirect', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/finance/SustainabilityFund', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/services', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/services/currency-exchange', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/services/fees', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/services/iban', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/services/safe-boxes', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/services/transfers', category: 'شركات' },
    { url: 'https://www.islamicbank.ps/ar/business/services/western-union', category: 'شركات' },
];

const STOP_WORDS = new Set(['في', 'من', 'على', 'إلى', 'عن', 'مع', 'هذا', 'هذه', 'التي', 'الذي', 'أو', 'و', 'ما', 'كل', 'بعد', 'قبل', 'عند', 'كما', 'لكن', 'إذا', 'حتى']);

function hash(text) {
    return crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);
}

/** يستخرج أهم الكلمات المفتاحية من نص (لتحسين الاسترجاع). */
function extractKeywords(text, limit = 12) {
    const freq = {};
    (text.match(/[؀-ۿ]{3,}/g) || []).forEach(w => {
        if (!STOP_WORDS.has(w)) freq[w] = (freq[w] || 0) + 1;
    });
    return Object.keys(freq).sort((a, b) => freq[b] - freq[a]).slice(0, limit);
}

/** يقسّم نصاً طويلاً إلى مقاطع (~700 حرف) عند حدود الجُمل، ويقصّ بالطول إن لم توجد جُمل (مثل جداول الفروع). */
function chunkText(text, maxLen = 700) {
    const sentences = text.split(/(?<=[.!؟\n])\s+/);
    const chunks = [];
    let current = '';

    for (let s of sentences) {
        // إذا "الجملة" نفسها أطول من الحد (قائمة/جدول بلا نقاط) نقصّها على حدود المسافات
        while (s.length > maxLen) {
            let cut = s.lastIndexOf(' ', maxLen);
            if (cut <= 0) cut = maxLen;
            if (current) { chunks.push(current.trim()); current = ''; }
            chunks.push(s.slice(0, cut).trim());
            s = s.slice(cut);
        }
        if ((current + ' ' + s).length > maxLen && current) {
            chunks.push(current.trim());
            current = s;
        } else {
            current += ' ' + s;
        }
    }
    if (current.trim().length > 40) chunks.push(current.trim());
    return chunks;
}

/** يتحقق إن كان عنوان IP داخلياً/خاصاً (SSRF) — نرفض الاتصال به من رابط يضيفه مستخدم. */
function isPrivateIp(ip) {
    if (!ip) return true;
    if (net.isIP(ip) === 4) {
        const p = ip.split('.').map(Number);
        if (p[0] === 10 || p[0] === 127 || p[0] === 0) return true;
        if (p[0] === 169 && p[1] === 254) return true;
        if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
        if (p[0] === 192 && p[1] === 168) return true;
        return false;
    }
    if (net.isIP(ip) === 6) {
        const l = ip.toLowerCase();
        if (l === '::1' || l === '::') return true;
        if (l.startsWith('fe80:') || l.startsWith('fc') || l.startsWith('fd')) return true;
        if (l.startsWith('::ffff:')) return isPrivateIp(l.replace('::ffff:', ''));
        return false;
    }
    return true; // نوع غير معروف — نرفض تحفظاً
}

/** يجلب صفحة ويستخرج نصها النظيف وعنوانها. */
async function fetchPage(url) {
    const parsed = new URL(url);
    if (!/^https?:$/.test(parsed.protocol)) {
        throw new Error('نوع الرابط غير مدعوم — يجب أن يبدأ بـ http أو https');
    }
    const { data: html } = await axios.get(url, {
        timeout: 20000,
        maxRedirects: 3,
        // موقع البنك يرسل هيدر غير قياسي يرفضه parser الصارم في Node — نتساهل بقراءته
        insecureHTTPParser: true,
        headers: { 'User-Agent': 'SenitBankPS-KB-Bot/1.0 (+customer support knowledge sync)' },
        // منع SSRF: نتحقق من عنوان الـIP الفعلي وقت الاتصال (وليس فقط اسم النطاق) لأن روابط
        // خارجية يضيفها مستخدمون ممكن تشير لشبكة داخلية (127.0.0.1، 169.254.169.254...)؛
        // الفحص هون بيصير أثناء الـlookup الفعلي فما في ثغرة DNS rebinding بين الفحص والاتصال.
        lookup: (hostname, options, callback) => {
            dns.lookup(hostname, options, (err, address, family) => {
                if (err) return callback(err);
                const addresses = Array.isArray(address) ? address : [{ address, family }];
                if (addresses.some(a => isPrivateIp(a.address || address))) {
                    return callback(new Error('هذا الرابط يشير لعنوان شبكة داخلي غير مسموح'));
                }
                callback(null, address, family);
            });
        }
    });
    const $ = cheerio.load(html);

    // إزالة العناصر غير المفيدة — aside: قائمة "روابط سريعة" جانبية (accordion) مكرّرة حرفياً
    // بكل صفحات موقع البنك (مش داخل <nav> فما كانت تُزال)، وكانت تُلحق نص كل صفحات الموقع
    // بنفس قائمة روابط الخدمات كاملة (كل البطاقات، كل برامج التمويل...) بغض النظر عن موضوعها
    // الفعلي، ما يُغرق التطابق بالكلمات المفتاحية ويمنع استرجاع المحتوى الحقيقي لكل صفحة.
    $('script, style, nav, footer, header, aside, noscript, iframe, svg').remove();

    const title = ($('title').first().text() || $('h1').first().text() || '').trim();

    // التركيز على المحتوى الرئيسي إن وُجد، وإلا كامل الصفحة
    const root = $('main').length ? $('main') : $('body');
    let text = root.text().replace(/\s+/g, ' ').replace(/\s([،.؟!])/g, '$1').trim();

    return { title, text };
}

/**
 * يسحب رابطاً واحداً، يحوّل محتواه لمقاطع معرفة، ويحدّثها بجدول knowledge_base.
 * يحذف المقاطع القديمة لنفس الرابط قبل إدراج الجديدة → إعادة سحب نفس الرابط يحدّثه دائماً.
 * @param {string} url
 * @param {string} category - تصنيف افتراضي للمقاطع المستخرجة
 * @param {string} source - 'web' لصفحات البنك الرسمية الثابتة، 'external' لرابط يضيفه مستخدم
 */
async function ingestUrl(url, category, source = 'external') {
    const { title, text } = await fetchPage(url);
    if (!text || text.length < 80) {
        return { url, title, chunks: 0, status: 'empty' };
    }

    const chunks = chunkText(text);

    // حذف المقاطع القديمة لهذا الرابط (تحديث كامل)
    await supabase.from('knowledge_base').delete().eq('source_url', url);

    // embeddings لكل مقطع (للبحث الدلالي) — نضمّن عنوان الصفحة ليكون الموضوع أوضح للبحث
    const { embedTexts, toVectorLiteral } = require('./embeddingService');
    const vectors = await embedTexts(chunks.map(c => `${title || ''}\n${c}`));

    const rows = chunks.map((chunk, i) => ({
        title: `${title || url} (${i + 1})`,
        answer: chunk,
        category: category || 'استفسارات عامة',
        keywords: extractKeywords(chunk),
        source,
        source_url: url,
        content_hash: hash(chunk),
        is_active: true,
        embedding: vectors?.[i] ? toVectorLiteral(vectors[i]) : null
    }));

    if (rows.length) {
        const { error } = await supabase.from('knowledge_base').insert(rows);
        if (error) throw error;
    }

    return { url, title, chunks: rows.length, status: 'ok' };
}

/**
 * يسحب كل صفحات البنك، يحوّلها لمقاطع معرفة، ويحدّث جدول knowledge_base (مصدر 'web').
 */
async function ingestBankWebsite() {
    console.log('🌐 [Web Ingest] Starting bank website sync...');
    let totalChunks = 0;
    const results = [];

    for (const page of BANK_PAGES) {
        try {
            const result = await ingestUrl(page.url, page.category, 'web');
            totalChunks += result.chunks;
            results.push(result);
            if (result.status === 'empty') {
                console.warn(`⚠️ [Web Ingest] Skipped (empty): ${page.url}`);
            } else {
                console.log(`✅ [Web Ingest] ${page.url} → ${result.chunks} chunks`);
            }
        } catch (e) {
            console.error(`❌ [Web Ingest] ${page.url}:`, e.message);
            results.push({ url: page.url, chunks: 0, status: 'error', error: e.message });
        }
    }

    console.log(`🌐 [Web Ingest] Done. ${totalChunks} chunks from ${BANK_PAGES.length} pages.`);
    return { totalChunks, pages: results, syncedAt: new Date().toISOString() };
}

module.exports = { ingestBankWebsite, ingestUrl, BANK_PAGES };
