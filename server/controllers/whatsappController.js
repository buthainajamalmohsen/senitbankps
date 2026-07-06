const { supabase, defaultAgentId } = require('../config');
const { processMessageWithAI, evaluatePerformance, generateSuggestedReplies } = require('../services/aiService');
const { assignAgent } = require('../services/routingService');

const handleTwilioWebhook = async (req, res) => {
    try {
        const messageBody = req.body.Body;
        const senderPhone = req.body.From; // format: whatsapp:+1234567890

        console.log(`Received message from ${senderPhone}: ${messageBody}`);

        // Clean phone number (remove whatsapp: prefix)
        const cleanPhone = senderPhone.replace('whatsapp:', '');

        // 1. Find existing OPEN conversation
        let { data: conversation, error } = await supabase
            .from('conversations')
            .select('*')
            .eq('customer_phone', cleanPhone)
            .eq('status', 'open')
            .maybeSingle();

        if (error) throw error;

        // 2. Create new conversation if none exists
        if (!conversation) {
            const assignedAgentId = await assignAgent();

            if (!assignedAgentId) {
                return res.status(500).send('Configuration Error: No default agent or eligible agents available');
            }

            const { data: newConv, error: createError } = await supabase
                .from('conversations')
                .insert({
                    user_id: assignedAgentId,
                    customer_name: 'WhatsApp User',
                    customer_phone: cleanPhone,
                    channel: 'whatsapp',
                    status: 'open'
                })
                .select()
                .single();

            if (createError) throw createError;
            conversation = newConv;
        }

        // 3. Store message
        const { error: msgError } = await supabase
            .from('conversation_messages')
            .insert({
                conversation_id: conversation.id,
                content: messageBody,
                sender_type: 'customer',
                sender_name: conversation.customer_name || 'Customer',
                sent_at: new Date()
            });

        if (msgError) throw msgError;

        // 4. Async AI Analysis
        processMessageWithAI(conversation.id, messageBody, cleanPhone).catch(err => console.error("Async AI Error:", err));

        // Respond to Twilio
        res.type('text/xml').send('<Response></Response>');

    } catch (err) {
        console.error('Webhook Controller Error:', err);
        res.status(500).send('Internal Server Error');
    }
};

const handleEvaluation = async (req, res) => {
    const { conversations, employee_name } = req.body;

    if (!conversations || !employee_name) {
        return res.status(400).json({ error: 'Missing required data: conversations and employee_name' });
    }

    try {
        const evaluation = await evaluatePerformance(employee_name, conversations);

        // Persist evaluation to DB for analytics
        // Get employee ID from the first conversation (they should all belong to the same agent)
        const employeeId = conversations[0]?.user_id;
        const supervisorId = req.user?.id;

        if (employeeId && evaluation) {
            const conversationId = conversations[0]?.id || null;
            const { error: saveError } = await supabase
                .from('evaluations')
                .insert([{
                    employee_id: employeeId,
                    supervisor_id: supervisorId,
                    conversation_id: conversationId,
                    overall_score: evaluation.overall_score || 0,
                    summary: evaluation.summary,
                    strengths: evaluation.strengths || [],
                    improvements: evaluation.improvements || [],
                    status: 'confirmed'
                }]);

            if (saveError) console.error('Failed to save evaluation to DB:', saveError);
        }

        res.json({ success: true, evaluation });
    } catch (error) {
        console.error('Evaluation Controller Error:', error);
        res.status(500).json({ error: error.message });
    }
};

const handleSuggestReplies = async (req, res) => {
    const { conversation } = req.body;

    if (!conversation) {
        return res.status(400).json({ error: 'Missing conversation data' });
    }

    try {
        const suggestions = await generateSuggestedReplies(conversation);

        // تنظيف الاقتراحات من التغريب ورموز التنسيق (نفس منظّف ردود البوت)
        const { cleanArabicReply } = require('../services/botService');
        if (Array.isArray(suggestions?.suggestions)) {
            suggestions.suggestions = suggestions.suggestions
                .map(s => (typeof s === 'string' ? cleanArabicReply(s) : s))
                .filter(s => s && s.length > 3);
        }

        res.json({ success: true, suggestions });
    } catch (error) {
        console.error('Suggest Replies Controller Error:', error);
        res.status(500).json({ error: error.message });
    }
};

module.exports = {
    handleTwilioWebhook,
    handleEvaluation,
    handleSuggestReplies
};
