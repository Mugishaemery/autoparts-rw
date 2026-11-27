// Mounted at /api/ai
const router = require('express').Router();
const c = require('../controllers/aiController');
const { singleImage } = require('../middleware/upload');
const { aiLimiter } = require('../middleware/rateLimit');
const { identifyRules } = require('../middleware/chatValidators');

router.post('/identify', aiLimiter, singleImage('image'), identifyRules, c.identify);
router.get('/health', c.health);

module.exports = router;
