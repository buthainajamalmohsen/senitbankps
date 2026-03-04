const express = require('express');
const router = express.Router();
const { handleTwilioWebhook, handleEvaluation, handleSuggestReplies } = require('../controllers/whatsappController');
const { verifyWebhook, handleIncomingMessage, sendMessage, getMedia } = require('../controllers/metaWhatsappController');
const { validateTwilioWebhook } = require('../middleware/twilioValidator');
const { requireAuth } = require('../middleware/authMiddleware');
const { getGlobalStats, getPeriodicReports } = require('../controllers/AnalyticsController');

// Twilio Webhook (Legacy)
router.post('/webhook/twilio', validateTwilioWebhook, handleTwilioWebhook);

// Meta WhatsApp Webhook
router.get('/webhook/whatsapp', verifyWebhook);
router.post('/webhook/whatsapp', handleIncomingMessage);

// Dashboard: Send WhatsApp message
router.post('/api/whatsapp/send', requireAuth, sendMessage);

// AI Evaluation endpoint
router.post('/api/evaluate-conversation', requireAuth, handleEvaluation);

// AI Suggest Replies endpoint
router.post('/api/suggest-replies', requireAuth, handleSuggestReplies);

// Media proxy (authenticated)
router.get('/api/media/:mediaId', requireAuth, getMedia);

// Global Analytics (authenticated, managers/admins)
router.get('/api/analytics', requireAuth, getGlobalStats);
router.get('/api/analytics/reports', requireAuth, getPeriodicReports);

// Basic health check
router.get('/health', (req, res) => res.json({ status: 'healthy' }));

module.exports = router;
