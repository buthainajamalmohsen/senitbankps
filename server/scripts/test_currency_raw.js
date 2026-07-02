const https = require('https');

const options = {
    hostname: 'www.islamicbank.ps',
    path: '/currency-api',
    method: 'GET',
    headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json, */*',
        'Referer': 'https://www.islamicbank.ps/ar/personal/electronic-services/currencyexchange',
        'Accept-Language': 'ar,en;q=0.9',
    },
    rejectUnauthorized: false,
};

const req = https.request(options, (res) => {
    let raw = '';
    res.on('data', chunk => raw += chunk);
    res.on('end', () => {
        console.log('STATUS:', res.statusCode);
        console.log('SAMPLE:', raw.slice(0, 500));
        try {
            const json = JSON.parse(raw);
            console.log('\nPARSED KEYS:', Object.keys(json));
            const first = Object.entries(json)[0];
            if (first) console.log('FIRST ENTRY:', first[0], JSON.stringify(first[1]));
        } catch (e) {
            console.log('NOT JSON:', e.message);
        }
    });
});

req.on('error', e => console.error('REQ ERR:', e.message));
req.end();
