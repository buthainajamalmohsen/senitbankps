const axios = require('axios');
const cheerio = require('cheerio');

(async () => {
    const { data: html } = await axios.get(
        'https://www.islamicbank.ps/ar/personal/electronic-services/currencyexchange',
        { timeout: 15000, insecureHTTPParser: true, headers: { 'User-Agent': 'Mozilla/5.0' } }
    );

    const $ = cheerio.load(html);

    // ابحث عن أي كلمات تشير لـ API في السكربتات الداخلية
    $('script').each((_, el) => {
        const src = $(el).attr('src');
        const txt = $(el).html() || '';
        if (src) console.log('SCRIPT SRC:', src);
        if (txt.toLowerCase().includes('currency') || txt.toLowerCase().includes('exchange') || txt.includes('ajax') || txt.includes('fetch(')) {
            console.log('INLINE SCRIPT SAMPLE:', txt.slice(0, 500));
            console.log('---');
        }
    });

    // ابحث عن أي URL يبدو كـ API
    const matches = [...html.matchAll(/["'`](\/[^"'`\s]*(?:currency|exchange|rate|api)[^"'`\s]*)["'`]/gi)];
    console.log('\nAPI-like URLs found:');
    [...new Set(matches.map(m => m[1]))].forEach(u => console.log(u));

    // اطبع جزء من محتوى الجسم
    $('script,style,nav,footer,header,noscript').remove();
    const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
    console.log('\nBODY SAMPLE:', bodyText.slice(0, 600));
})().catch(e => console.error('ERR:', e.message));
