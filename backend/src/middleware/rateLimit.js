// Login rate limit: max 5 FAILED attempts per 15 minutes per IP (NFR2).
const rateLimit = require('express-rate-limit');

exports.loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true, // correct logins do not count
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    res.status(429).json({
      success: false,
      code: 'TOO_MANY_ATTEMPTS',
      message: {
        en: 'Too many failed attempts. Try again in 15 minutes.',
        rw: 'Wagerageje inshuro nyinshi bidakunze. Ongera ugerageze nyuma y\'iminota 15.',
      },
    }),
});

// Protects the AI service and the chatbot from being spammed.
const makeLimiter = (max, en, rw) =>
  rateLimit({
    windowMs: 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ success: false, code: 'RATE_LIMITED', message: { en, rw } }),
  });

exports.aiLimiter = makeLimiter(10, 'Too many photos. Please wait a minute.', 'Amafoto ni menshi. Tegereza umunota umwe.');
exports.chatLimiter = makeLimiter(40, 'Too many messages. Please wait a minute.', 'Ubutumwa ni bwinshi. Tegereza umunota umwe.');

// Payments: a person cannot start more than 5 payment requests per minute.
exports.paymentLimiter = makeLimiter(5, 'Too many payment attempts. Please wait a minute.', 'Wagerageje kwishyura inshuro nyinshi. Tegereza umunota umwe.');

// Seller photo uploads: 20 per minute.
exports.uploadLimiter = makeLimiter(20, 'Too many uploads. Please wait a minute.', 'Amafoto yoherejwe ni menshi. Tegereza umunota umwe.');
