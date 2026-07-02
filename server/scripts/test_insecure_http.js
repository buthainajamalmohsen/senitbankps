process.env.NODE_OPTIONS = '--insecure-http-parser';
const https = require('https');

const options = {
    hostname: 'www.islamicbank.ps',
    path: '/currency-api',
    method: 'GET',
    headers: {
        'User-Agent': 'Mozilla/5.0',
        'Accept': 'application/json',
        'Referer': 'https://www.islamicbank.ps/ar/personal/electronic-services/currencyexchange',
    },
    rejectUnauthorized: false,
    // تجاوز أخطاء الـ headers
    checkServerIdentity: () => undefined,
};

// جرب بـ http module الـ raw
const http_module = require('http');
const https_module = require('https');

function fetchRaw(url) {
    return new Promise((resolve, reject) => {
        const lib = url.startsWith('https') ? https_module : http_module;
        const req = lib.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                'Accept': 'application/json, */*;q=0.8',
                'Referer': 'https://www.islamicbank.ps/ar/personal/electronic-services/currencyexchange',
                'Accept-Language': 'ar,en;q=0.9',
            },
            rejectUnauthorized: false,
            insecureHTTPParser: true,
        }, (res) => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, data }));
        });
        req.on('error', reject);
        req.setTimeout(10000, () => { req.destroy(); reject(new Error('timeout')); });
    });
}

(async () => {
    try {
        const result = await fetchRaw('https://www.islamicbank.ps/currency-api');
        console.log('STATUS:', result.status);
        console.log('CONTENT-TYPE:', result.headers['content-type']);
        console.log('DATA:', result.data.slice(0, 500));
        try {
            const json = JSON.parse(result.data);
            console.log('\nKEYS:', Object.keys(json));
            const first = Object.entries(json)[0];
            console.log('FIRST:', first[0], '->', JSON.stringify(first[1]));
        } catch (e) {
            console.log('Parse error:', e.message);
        }
    } catch (e) {
        console.error('ERR:', e.message);
    }
})();
