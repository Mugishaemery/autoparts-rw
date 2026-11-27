// Mounted at /api/payments (Buyer only). POST /api/payments/momo = mobile money (MTN or Airtel)
const router = require('express').Router();
const c = require('../controllers/paymentController');
const { protect, requireRole } = require('../middleware/auth');
const { payRules, idParam } = require('../middleware/shopValidators');
const { paymentLimiter } = require('../middleware/rateLimit');

router.use(protect);
router.post('/momo', requireRole('buyer'), paymentLimiter, payRules, c.pay);
router.get('/:id', idParam, c.status);
router.get('/:id/receipt', idParam, c.receipt);

module.exports = router;
