require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const { createClient } = require('@supabase/supabase-js');
const OpenAI = require('openai');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

const openai = new OpenAI({
    apiKey: process.env.OPENROUTER_API_KEY,
    baseURL: 'https://openrouter.ai/api/v1',
    defaultHeaders: {
        'HTTP-Referer': 'https://senitbankps.com',
        'X-Title': 'SenitBankPS'
    }
});

const whatsapp = {
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
    verifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN,
    businessAccountId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID
};

const huggingface = {
    apiKey: process.env.HUGGINGFACE_API_KEY
};

const groq = {
    apiKey: process.env.GROQ_API_KEY
};

// عميل Groq (متوافق مع OpenAI API) — للنص والرؤية، سريع وثابت ومجاني
const groqClient = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: 'https://api.groq.com/openai/v1'
});

const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN || '';

const defaultAgentId = process.env.DEFAULT_AGENT_ID;

const port = process.env.PORT || 5000;

module.exports = { supabase, openai, groqClient, whatsapp, huggingface, groq, twilioAuthToken, defaultAgentId, port };
