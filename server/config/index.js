const { createClient } = require('@supabase/supabase-js');
const OpenAI = require('openai');
require('dotenv').config();

// Supabase Client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// OpenRouter Client (OpenAI compatible)
const openai = new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY,
});

module.exports = {
    supabase,
    openai,
    port: process.env.PORT || 5000,
    defaultAgentId: process.env.DEFAULT_AGENT_ID,
    whatsapp: {
        phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '985846887945796',
        businessAccountId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || '2042089216580657',
        accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
        verifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN
    },
    huggingface: {
        apiKey: process.env.HUGGINGFACE_API_KEY
    },
    twilioAuthToken: process.env.TWILIO_AUTH_TOKEN
};
