// Backend entry point. Security middleware is added BEFORE routes.
require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const passport = require('./config/passport');
const connectDB = require('./config/db');

const app = express();
app.set('trust proxy', 1); // Railway sits behind a proxy; needed for correct IP in rate limiting

app.use(helmet()); // secure HTTP headers
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true })); // ONLY our frontend may call us
app.use(express.json({ limit: '10kb' })); // small body limit
app.use(cookieParser());
app.use(mongoSanitize()); // removes $ and . keys => blocks NoSQL injection
app.use(passport.initialize());

// Health check for Railway + examiners: GET /api/health
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'backend', time: new Date().toISOString() }));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/vehicles', require('./routes/vehicleRoutes'));
app.use('/api/parts', require('./routes/partRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/wishlist', require('./routes/wishlistRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/seller', require('./routes/sellerRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/images', require('./routes/imageRoutes'));

// Last: one place that handles unexpected errors (never leak details to the user).
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    success: false,
    code: 'SERVER_ERROR',
    message: { en: 'Something went wrong. Please try again.', rw: 'Hari ikibazo cyabaye. Ongera ugerageze.' },
  });
});

const PORT = process.env.PORT || 5000;
// First deploy helper: AUTO_SEED=true creates the admin, categories, vehicles and 30 sample parts if the database is empty.
async function autoSeed() {
  try {
    console.log(await require('./seed/createAdmin').ensureAdmin());
    const r = await require('./seed/seedParts').seedAll({ reset: false });
    console.log(r.skipped ? 'Seed skipped: parts already exist' : `Seeded ${r.parts} parts, ${r.vehicles} vehicles`);
  } catch (e) {
    console.error('Auto seed failed:', e.message);
  }
}

connectDB()
  .then(async () => {
    if (process.env.AUTO_SEED === 'true') await autoSeed();
    app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
  })
  .catch((e) => {
    console.error('DB connection failed', e.message);
    process.exit(1);
  });
