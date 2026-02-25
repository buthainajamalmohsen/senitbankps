const express = require('express');
const router = express.Router();
const { handleTwilioWebhook, handleEvaluation } = require('../controllers/whatsappController');
const { verifyWebhook, handleIncomingMessage, sendMessage } = require('../controllers/metaWhatsappController');
const { validateTwilioWebhook } = require('../middleware/twilioValidator');
const { requireAuth } = require('../middleware/authMiddleware');

// Twilio Webhook (Legacy)
router.post('/webhook/twilio', validateTwilioWebhook, handleTwilioWebhook);

// Meta WhatsApp Webhook
router.get('/webhook/whatsapp', verifyWebhook);
router.post('/webhook/whatsapp', handleIncomingMessage);

// Dashboard: Send WhatsApp message
router.post('/api/whatsapp/send', requireAuth, sendMessage);

// AI Evaluation endpoint
router.post('/api/evaluate-conversation', requireAuth, handleEvaluation);

// Basic health check
router.get('/health', (req, res) => res.json({ status: 'healthy' }));

module.exports = router;
