// محاكاة استقبال رسالة واتساب حقيقية عبر Webhook محلي، بدون الحاجة لرقم واتساب فعلي.
// الاستخدام: node test_incoming_whatsapp.js ["نص الرسالة"] [رقم الهاتف]
const message = process.argv[2] || 'السلام عليكم، بدي أستفسر عن رصيد حسابي';
const phone = process.argv[3] || '970599000001';
const port = process.env.PORT || 5000;
const url = `http://localhost:${port}/webhook/whatsapp`;

const payload = {
    entry: [{
        changes: [{
            value: {
                contacts: [{ profile: { name: 'عميل تجريبي' } }],
                messages: [{
                    id: `test.${Date.now()}`,
                    from: phone,
                    timestamp: String(Math.floor(Date.now() / 1000)),
                    type: 'text',
                    text: { body: message }
                }]
            }
        }]
    }]
};

async function sendTestMessage() {
    console.log(`📨 Sending test message from ${phone} to ${url}`);
    console.log(`   Message: "${message}"`);

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        console.log(`✅ Server responded with status ${response.status}`);
        console.log('Check the dashboard / server logs for the conversation and bot reply.');
    } catch (error) {
        console.error('❌ Request failed. Is the server running (npm run server / node server/index.js)?', error.message);
    }
}

sendTestMessage();
