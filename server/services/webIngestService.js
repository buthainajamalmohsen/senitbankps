const axios = require('axios');
const cheerio = require('cheerio');
const crypto = require('crypto');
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

/** يجلب صفحة ويستخرج نصها النظيف وعنوانها. */
async function fetchPage(url) {
    const { data: html } = await axios.get(url, {
        timeout: 20000,
        // موقع البنك يرسل هيدر غير قياسي يرفضه parser الصارم في Node — نتساهل بقراءته
        insecureHTTPParser: true,
        headers: { 'User-Agent': 'SenitBankPS-KB-Bot/1.0 (+customer support knowledge sync)' }
    });
    const $ = cheerio.load(html);

    // إزالة العناصر غير المفيدة
    $('script, style, nav, footer, header, noscript, iframe, svg').remove();

    const title = ($('title').first().text() || $('h1').first().text() || '').trim();

    // التركيز على المحتوى الرئيسي إن وُجد، وإلا كامل الصفحة
    const root = $('main').length ? $('main') : $('body');
    let text = root.text().replace(/\s+/g, ' ').replace(/\s([،.؟!])/g, '$1').trim();

    return { title, text };
}

/**
 * يسحب كل صفحات البنك، يحوّلها لمقاطع معرفة، ويحدّث جدول knowledge_base (مصدر 'web').
 * يحذف مقاطع الموقع القديمة لكل رابط قبل إدراج الجديدة → يبقى المحتوى محدّثاً دائماً.
 */
async function ingestBankWebsite() {
    console.log('🌐 [Web Ingest] Starting bank website sync...');
    let totalChunks = 0;
    const results = [];

    for (const page of BANK_PAGES) {
        try {
            const { title, text } = await fetchPage(page.url);
            if (!text || text.length < 80) {
                console.warn(`⚠️ [Web Ingest] Skipped (empty): ${page.url}`);
                results.push({ url: page.url, chunks: 0, status: 'empty' });
                continue;
            }

            const chunks = chunkText(text);

            // حذف المقاطع القديمة لهذا الرابط (تحديث كامل)
            await supabase.from('knowledge_base').delete().eq('source', 'web').eq('source_url', page.url);

            // embeddings لكل مقطع (للبحث الدلالي) — نضمّن عنوان الصفحة ليكون الموضوع أوضح للبحث
            const { embedTexts, toVectorLiteral } = require('./embeddingService');
            const vectors = await embedTexts(chunks.map(c => `${title || ''}\n${c}`));

            const rows = chunks.map((chunk, i) => ({
                title: `${title || 'موقع البنك'} (${i + 1})`,
                answer: chunk,
                category: page.category,
                keywords: extractKeywords(chunk),
                source: 'web',
                source_url: page.url,
                content_hash: hash(chunk),
                is_active: true,
                embedding: vectors?.[i] ? toVectorLiteral(vectors[i]) : null
            }));

            if (rows.length) {
                const { error } = await supabase.from('knowledge_base').insert(rows);
                if (error) throw error;
            }

            totalChunks += rows.length;
            results.push({ url: page.url, chunks: rows.length, status: 'ok' });
            console.log(`✅ [Web Ingest] ${page.url} → ${rows.length} chunks`);
        } catch (e) {
            console.error(`❌ [Web Ingest] ${page.url}:`, e.message);
            results.push({ url: page.url, chunks: 0, status: 'error', error: e.message });
        }
    }

    console.log(`🌐 [Web Ingest] Done. ${totalChunks} chunks from ${BANK_PAGES.length} pages.`);
    return { totalChunks, pages: results, syncedAt: new Date().toISOString() };
}

module.exports = { ingestBankWebsite, BANK_PAGES };
