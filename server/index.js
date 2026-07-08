const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { port, supabase } = require('./config');
const apiRoutes = require('./routes/api');

const app = express();

// CORS — whitelist من env (فاصلة بين الـ origins)
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:3000')
    .split(',').map(o => o.trim()).filter(Boolean);

app.use(cors({
    origin: (origin, cb) => {
        // السماح لطلبات السيرفر-سيرفر (بدون origin) + الـ origins المسموحة
        if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
        cb(new Error('Not allowed by CORS'));
    },
    credentials: true
}));

// Rate limiting — الأكثر تقييداً أولاً
app.use('/api/admin/notify-registration', rateLimit({ windowMs: 60 * 60_000, max: 5, standardHeaders: true, legacyHeaders: false }));
app.use('/webhook', rateLimit({ windowMs: 10_000, max: 20, standardHeaders: true, legacyHeaders: false }));
app.use('/api', rateLimit({ windowMs: 60_000, max: 100, standardHeaders: true, legacyHeaders: false }));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request Logger
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

// Routes
app.use('/', apiRoutes);

// Root route
app.get('/', (req, res) => {
  res.send('SenitBankPS Intelligence Engine Backend is running');
});

// ── Daily AI Summary (runs every midnight) — انظر services/dailySummaryService ──
async function generateDailySummary() {
  try {
    const { generateDailySummary: gen } = require('./services/dailySummaryService');
    await gen({ notifyAdmin: true });
  } catch (e) {
    console.error('[Daily Summary Error]:', e.message);
  }
}

// ── مزامنة موقع البنك إلى قاعدة المعرفة (يومياً + عند الإقلاع) ──
async function syncBankWebsite() {
  try {
    const { ingestBankWebsite } = require('./services/webIngestService');
    await ingestBankWebsite();
  } catch (e) {
    console.error('[Web Sync Error]:', e.message);
  }
}

function scheduleMidnightCron() {
  const now = new Date();
  const nextMidnight = new Date(now);
  nextMidnight.setDate(nextMidnight.getDate() + 1);
  nextMidnight.setHours(0, 0, 0, 0);
  const msUntilMidnight = nextMidnight.getTime() - now.getTime();

  setTimeout(() => {
    generateDailySummary();
    syncBankWebsite();
    setInterval(generateDailySummary, 24 * 60 * 60 * 1000);
    setInterval(syncBankWebsite, 24 * 60 * 60 * 1000);
  }, msUntilMidnight);

  // تشغيلة أولى بعد دقيقة من الإقلاع لتعبئة/تحديث محتوى الموقع
  setTimeout(syncBankWebsite, 60 * 1000);

  console.log(`⏰ [Cron] Daily summary + website sync scheduled in ${Math.round(msUntilMidnight / 60000)} minutes.`);
}

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received. Shutting down gracefully...');
  process.exit(0);
});
process.on('SIGINT', () => {
  console.log('🛑 SIGINT received. Shutting down gracefully...');
  process.exit(0);
});

// Start Server
app.listen(port, () => {
  console.log(`🚀 Server is running on port ${port}`);
  scheduleMidnightCron();

  // مراقب SLA: تنبيه المشرفين عند محادثات بلا رد
  const { startSlaMonitor } = require('./services/slaService');
  startSlaMonitor();

  // مراقب التقييم: بعد 7 دقائق من سكوت العميل يرسل استبيان الرضا تلقائياً
  const { startCsatMonitor } = require('./services/csatService');
  startCsatMonitor();
});
