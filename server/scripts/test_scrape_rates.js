const axios = require('axios');
const cheerio = require('cheerio');

(async () => {
    const { data: html } = await axios.get(
        'https://www.islamicbank.ps/ar/personal/electronic-services/currencyexchange',
        {
            timeout: 15000,
            insecureHTTPParser: true,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'text/html,application/xhtml+xml',
                'Accept-Language': 'ar,en;q=0.9',
            }
        }
    );

    const $ = cheerio.load(html);

    // ابحث عن الجداول
    $('table').each((i, table) => {
        console.log(`\n=== TABLE ${i} ===`);
        $(table).find('tr').each((j, row) => {
            const cells = $(row).find('th,td').map((_, c) => $(c).text().trim()).get();
            if (cells.some(c => c)) console.log(cells.join(' | '));
        });
    });

    // ابحث عن أي عناصر تحتوي على أرقام تبدو أسعار صرف
    const text = $('body').text();
    const ratePattern = /[\d]+\.[\d]{3,4}/g;
    const rates = [...text.matchAll(ratePattern)].map(m => m[0]);
    console.log('\nRate-like numbers found:', [...new Set(rates)]);
})().catch(e => console.error('ERR:', e.message));
