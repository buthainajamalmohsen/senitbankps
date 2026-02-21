import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// وظيفة بسيطة لقراءة ملف .env بدون مكتبات خارجية
function loadEnv(envPath) {
    if (!fs.existsSync(envPath)) {
        console.error(`Error: .env file not found at ${envPath}`);
        return {};
    }
    const content = fs.readFileSync(envPath, 'utf8');
    const config = {};
    content.split('\n').forEach(line => {
        const [key, ...value] = line.split('=');
        if (key && value) {
            config[key.trim()] = value.join('=').trim().replace(/^["']|["']$/g, '');
        }
    });
    return config;
}

async function testConnection() {
    const env = loadEnv(path.join(__dirname, 'server', '.env'));
    const WHATSAPP_PHONE_NUMBER_ID = env.WHATSAPP_PHONE_NUMBER_ID;
    const WHATSAPP_ACCESS_TOKEN = env.WHATSAPP_ACCESS_TOKEN;

    const test_phone_number = "972597992340";

    if (!WHATSAPP_PHONE_NUMBER_ID || !WHATSAPP_ACCESS_TOKEN) {
        console.error("Missing WhatsApp credentials in server/.env");
        return;
    }

    console.log("Testing WhatsApp Connection...");
    console.log(`Using Phone ID: ${WHATSAPP_PHONE_NUMBER_ID}`);

    const url = `https://graph.facebook.com/v18.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`;

    const body = JSON.stringify({
        messaging_product: "whatsapp",
        to: test_phone_number,
        type: "text",
        text: { body: "مرحباً! هذا اختبار لربط نظام سنباط بنك (PIB) مع واتساب. إذا وصلت هذه الرسالة، فالربط ناجح! ✅" }
    });

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
                'Content-Type': 'application/json'
            },
            body: body
        });

        const data = await response.json();

        if (response.ok) {
            console.log("Success! Message sent.");
            console.log("Response Data:", JSON.stringify(data, null, 2));
        } else {
            console.error("Connection Failed! ❌");
            console.error("Error Details:", JSON.stringify(data, null, 2));
        }
    } catch (error) {
        console.error("Network Error:", error.message);
    }
}

testConnection();
