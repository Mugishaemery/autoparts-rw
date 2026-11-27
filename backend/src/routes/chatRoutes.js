// Mounted at /api/chat. Guests can chat; logged-in users can also track orders and add to cart.
const router = require('express').Router();
const c = require('../controllers/chatController');
const { optionalAuth } = require('../middleware/auth');
const { chatLimiter } = require('../middleware/rateLimit');
const { chatRules } = require('../middleware/chatValidators');

router.post('/', chatLimiter, optionalAuth, chatRules, c.chat);

module.exports = router;
