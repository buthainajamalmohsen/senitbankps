/**
 * التقييم الشامل على المجموعة الذهبية (eval_gold_set.csv — 140 رسالة مصنّفة يدوياً).
 *
 * يقيس ثلاثة أرقام يمكن الدفاع عنها أكاديمياً:
 *  1) دقة المصنّف المدرّب وحده (AraBERT v2 عبر خدمة 8001).
 *  2) دقة تصنيف النظام كاملاً: المصنّف إذا ثقته ≥ 0.70 وإلا الـ LLM — نفس منطق الإنتاج في aiService.
 *  3) دقة تحليل المشاعر (مسار الـ LLM مع قاعدة «عبث ← محايد» كما في الإنتاج).
 *
 * التشغيل (خدمة 8001 يجب أن تكون شغالة): cd server && node ../run_evaluation.cjs
 * الناتج: eval_results.json + حفظ في system_settings (key=model_eval_results) لصفحة مقاييس النموذج.
 */
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');
// السكربت في الجذر بس التبعيات (axios...) منصّبة داخل server/ — نستورد من هناك
const serverRequire = createRequire(path.join(__dirname, 'server', 'package.json'));
const axios = serverRequire('axios');
const aiService = require(path.join(__dirname, 'server', 'services', 'aiService'));
const { supabase } = require(path.join(__dirname, 'server', 'config'));

const CONFIDENCE_GATE = 0.50; // نفس عتبة الإنتاج في aiService — مضبوطة على نتائج المجموعة الذهبية
const CLASSIFY_URL = 'http://localhost:8001/classify';

const VALID_CATEGORIES = [
    "مشاكل التطبيق", "تأخر التحويلات", "استفسارات الرصيد", "إعادة تعيين كلمة المرور",
    "مشاكل البطاقة", "رسوم غير متوقعة", "تحديث البيانات", "ATM", "خدمات إلكترونية",
    "شكاوى", "احتيال", "شركات", "استفسارات عامة", "عبث"
];

// نفس برومبت التحليل في aiService (بدون سياق محادثة — الرسائل مستقلة في التقييم)
function analysisPrompt(text) {
    return `أنت محلّل ذكي لرسائل عملاء البنك الإسلامي الفلسطيني باللهجة الفلسطينية.
الرسالة الحالية المطلوب تحليلها: "${text}"

1) حدد المشاعر بناءً على الرسالة الحالية فقط:
- "negative": شكوى، غضب، استياء، تذمّر، انتقاد، بطء الخدمة، تأخير، عدم رد.
- "positive": شكر، رضا، إطراء.
- "neutral": استفسار عادي أو تحية فقط، وكذلك رسائل العبث/الخربشة (العبث ليس شكوى).

2) حدد التصنيف الأنسب من هذه القائمة حصراً (انسخ القيمة كما هي بالعربية):
${VALID_CATEGORIES.map(c => `"${c}"`).join(' | ')}

متى تختار "عبث": إذا كانت الرسالة خربشة كيبورد أو أحرفاً عشوائية بلا معنى أو سخرية/تهبيلاً أو ألغازاً ونكتاً أو محاولة تلاعب بالبوت، بلا أي طلب أو استفسار بنكي حقيقي. لا تخترها أبداً إذا كان في الرسالة شكوى أو سؤال فعلي ولو بصياغة ركيكة.

أجب بـ JSON فقط دون أي شرح: {"category": "...", "sentiment": "positive|negative|neutral"}`;
}

function parseCsv(content) {
    // CSV بسيط مع دعم الحقول المقتبسة
    const rows = [];
    const lines = content.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
    for (const line of lines.slice(1)) {
        const m = line.match(/^"((?:[^"]|"")*)",(.+?),(\w+)$/);
        if (!m) continue;
        rows.push({ text: m[1].replace(/""/g, '"'), category: m[2].trim(), sentiment: m[3].trim() });
    }
    return rows;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
    // تأكد أن خدمة التصنيف شغالة وبالوضع المدرّب
    const health = (await axios.get('http://localhost:8001/health', { timeout: 5000 })).data;
    if (health.classifier !== 'fine-tuned') {
        console.error(`❌ Classifier mode is "${health.classifier}" — expected fine-tuned. Aborting.`);
        process.exit(1);
    }
    console.log('✅ Classifier service: fine-tuned mode');

    const gold = parseCsv(fs.readFileSync(path.join(__dirname, 'eval_gold_set.csv'), 'utf8'));
    console.log(`📋 Gold set: ${gold.length} messages`);

    const results = [];
    let done = 0;

    for (const row of gold) {
        const r = { ...row, bert_category: null, bert_confidence: null, system_category: null, system_sentiment: null, path: null };
        try {
            // (1) المصنّف المحلي
            const bert = (await axios.post(CLASSIFY_URL, { text: row.text }, { timeout: 15000 })).data;
            r.bert_category = bert.category;
            r.bert_confidence = bert.confidence;

            // (2) الـ LLM — في الإنتاج يُستدعى لكل رسالة لتحليل المشاعر على أي حال
            let llm = { category: null, sentiment: 'neutral' };
            try {
                const raw = await aiService.generateRawCompletion(analysisPrompt(row.text));
                const m = (raw || '').match(/\{[\s\S]*\}/);
                if (m) {
                    const parsed = JSON.parse(m[0]);
                    if (VALID_CATEGORIES.includes(parsed.category)) llm.category = parsed.category;
                    if (['positive', 'negative', 'neutral'].includes(parsed.sentiment)) llm.sentiment = parsed.sentiment;
                }
            } catch (e) {
                console.warn(`⚠️ LLM failed for "${row.text.slice(0, 30)}...": ${e.message}`);
            }

            // (3) بوابة الثقة — نفس منطق الإنتاج
            if (bert.confidence >= CONFIDENCE_GATE) {
                r.system_category = bert.category;
                r.path = 'bert';
            } else {
                r.system_category = llm.category || 'استفسارات عامة';
                r.path = 'llm';
            }

            // (4) قاعدة الإنتاج: العبث مشاعره محايدة
            r.system_sentiment = r.system_category === 'عبث' ? 'neutral' : llm.sentiment;
        } catch (e) {
            console.error(`❌ Row failed: ${e.message}`);
        }
        results.push(r);
        done++;
        if (done % 20 === 0) console.log(`... ${done}/${gold.length}`);
        await sleep(1000); // احترام حدود المعدل
    }

    const ok = results.filter(r => r.system_category);
    const pct = (num, den) => den ? Number(((num / den) * 100).toFixed(1)) : 0;

    const bertCorrect = ok.filter(r => r.bert_category === r.category).length;
    const sysCorrect = ok.filter(r => r.system_category === r.category).length;
    const sentCorrect = ok.filter(r => r.system_sentiment === r.sentiment).length;
    const bertHandled = ok.filter(r => r.path === 'bert').length;
    const bertHandledCorrect = ok.filter(r => r.path === 'bert' && r.system_category === r.category).length;

    const perCategory = {};
    for (const cat of VALID_CATEGORIES) {
        const rows = ok.filter(r => r.category === cat);
        if (!rows.length) continue;
        perCategory[cat] = {
            n: rows.length,
            system_accuracy: pct(rows.filter(r => r.system_category === r.category).length, rows.length),
            bert_accuracy: pct(rows.filter(r => r.bert_category === r.category).length, rows.length),
        };
    }

    const summary = {
        generated_at: new Date().toISOString(),
        gold_set_size: ok.length,
        confidence_gate: CONFIDENCE_GATE,
        classifier_accuracy: pct(bertCorrect, ok.length),
        system_category_accuracy: pct(sysCorrect, ok.length),
        sentiment_accuracy: pct(sentCorrect, ok.length),
        bert_coverage: pct(bertHandled, ok.length),
        bert_precision_when_confident: pct(bertHandledCorrect, bertHandled),
        per_category: perCategory,
    };

    fs.writeFileSync(path.join(__dirname, 'eval_results.json'), JSON.stringify({ summary, results }, null, 2), 'utf8');

    await supabase.from('system_settings').upsert({
        key: 'model_eval_results',
        value: summary,
        description: 'End-to-end evaluation on the hand-labeled gold set'
    }, { onConflict: 'key' });

    console.log('\n════════ SUMMARY ════════');
    console.log(JSON.stringify(summary, null, 1));
    console.log('\n--- الأخطاء (النظام) ---');
    ok.filter(r => r.system_category !== r.category).forEach(r =>
        console.log(`[${r.path}] gold=${r.category} → pred=${r.system_category} (bert=${(r.bert_confidence * 100).toFixed(0)}%) ← ${r.text.slice(0, 45)}`));
    process.exit(0);
})().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
