/**
 * يسحب محتوى موقع البنك إلى قاعدة المعرفة (مصدر 'web').
 * شغّله يدوياً أو عبر جدولة (Task Scheduler / cron) ليبقى المحتوى محدّثاً.
 *
 * التشغيل:  node server/scripts/ingest_website.js
 */
const { ingestBankWebsite } = require('../services/webIngestService');

ingestBankWebsite()
    .then(r => {
        console.log('\n📊 Summary:', JSON.stringify(r, null, 2));
        process.exit(0);
    })
    .catch(e => {
        console.error('Fatal:', e.message);
        process.exit(1);
    });
