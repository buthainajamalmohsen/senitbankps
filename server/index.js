const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const twilio = require('twilio');
const OpenAI = require('openai');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // For Twilio webhooks

// Supabase Client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY; // Use Service Role Key for backend operations
const supabase = createClient(supabaseUrl, supabaseKey);

// OpenRouter Client (OpenAI compatible)
const openai = new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY,
});

// Twilio Client (Optional, for outbound messages)
// const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

// Validation Middleware
const validateTwilioWebhook = (req, res, next) => {
    // TODO: Add strict Twilio signature validation using twilio.validateRequest
    // const twilioSignature = req.headers['x-twilio-signature'];
    // const url = 'https://YOUR_DOMAIN/webhook/twilio';
    // const params = req.body;
    // if (twilio.validateRequest(process.env.TWILIO_AUTH_TOKEN, twilioSignature, url, params)) {
    //   next();
    // } else {
    //   return res.status(403).send('Invalid Signature');
    // }
    next(); // Bypassing for dev/demo
};

// Route: Root
app.get('/', (req, res) => {
    res.send('SenitBankPS Backend is running');
});

// Route: Twilio Webhook for Incoming WhatsApp Messages
app.post('/webhook/twilio', validateTwilioWebhook, async (req, res) => {
    try {
        const messageBody = req.body.Body;
        const senderPhone = req.body.From; // format: whatsapp:+1234567890
        const recipientPhone = req.body.To;

        console.log(`Received message from ${senderPhone}: ${messageBody}`);

        // Clean phone number (remove whatsapp: prefix)
        const cleanPhone = senderPhone.replace('whatsapp:', '');

        // 1. Find existing OPEN conversation for this customer
        let { data: conversation, error } = await supabase
            .from('conversations')
            .select('*')
            .eq('customer_phone', cleanPhone)
            .eq('status', 'open')
            .maybeSingle();

        if (error) {
            console.error('Error finding conversation:', error);
            return res.status(500).send('Database Error');
        }

        // 2. If no open conversation, create one
        if (!conversation) {
            console.log('Creating new conversation for', cleanPhone);

            // Assign to a default agent (or first available admin - logic simplified here)
            // This requires a valid user_id from auth.users.
            // For now, using a placeholder or enviroment variable.
            const defaultAgentId = process.env.DEFAULT_AGENT_ID;

            if (!defaultAgentId) {
                console.error('DEFAULT_AGENT_ID not set');
                return res.status(500).send('Configuration Error: No default agent');
            }

            const { data: newConv, error: createError } = await supabase
                .from('conversations')
                .insert({
                    user_id: defaultAgentId,
                    customer_name: 'WhatsApp User', // Default name, can be updated later
                    customer_phone: cleanPhone,
                    channel: 'whatsapp',
                    status: 'open'
                })
                .select()
                .single();

            if (createError) {
                console.error('Error creating conversation:', createError);
                return res.status(500).send('Database Error');
            }
            conversation = newConv;
        }

        // 3. Store message in conversation_messages
        const { error: msgError } = await supabase
            .from('conversation_messages')
            .insert({
                conversation_id: conversation.id,
                content: messageBody,
                sender_type: 'customer',
                sender_name: conversation.customer_name || 'Customer',
                sent_at: new Date()
            });

        if (msgError) {
            console.error('Error storing message:', msgError);
            return res.status(500).send('Database Error');
        }

        // 4. Trigger AI Processing (Async)
        processMessageWithAI(conversation.id, messageBody, cleanPhone);

        // Respond to Twilio (optional, XML response)
        res.type('text/xml');
        res.send('<Response></Response>'); // Empty response acknowledges receipt

    } catch (err) {
        console.error('Webhook Error:', err);
        res.status(500).send('Internal Server Error');
    }
});

// Helper: Process Message with OpenRouter AI
async function processMessageWithAI(conversationId, message, customerPhone) {
    try {
        console.log(`Processing message for conversation ${conversationId} with AI...`);

        const response = await openai.chat.completions.create({
            model: "google/gemini-pro", // Example model via OpenRouter
            messages: [
                { role: "system", content: "Analyze the sentiment of this customer message. Return extremely concise analysis." },
                { role: "user", content: message }
            ],
            // OpenRouter specific parameters can be added here
        });

        const aiAnalysis = response.choices[0]?.message?.content;
        console.log('AI Analysis:', aiAnalysis);

        // Update conversation sentiment or add bot note (simplified)
        // You could update the conversation row here if schema supports it
        // await supabase.from('conversations').update({ sentiment: ... }).eq('id', conversationId);

    } catch (error) {
        console.error('AI Processing Error:', error);
    }
}

// Route: Evaluation Endpoint (similar to Edge function but via Express)
app.post('/api/evaluate-conversation', async (req, res) => {
    const { conversations, employee_name } = req.body;
    if (!conversations || !employee_name) return res.status(400).json({ error: 'Missing data' });

    try {
        // Call OpenRouter for comprehensive evaluation
        const prompt = `Evaluate performance for ${employee_name} based on:\n${JSON.stringify(conversations)}`;

        const response = await openai.chat.completions.create({
            model: "gpt-4-turbo", // or any advanced model
            messages: [
                { role: "system", content: "You are an expert QA evaluator. Provide JSON output." },
                { role: "user", content: prompt }
            ]
        });

        const evaluation = response.choices[0]?.message?.content;
        res.json({ success: true, evaluation });

    } catch (error) {
        console.error('Evaluation Error:', error);
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
