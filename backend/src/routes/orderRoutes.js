// Mounted at /api/orders.  Put fixed paths BEFORE /:id
const router = require('express').Router();
const c = require('../controllers/orderController');
const { protect, requireRole } = require('../middleware/auth');
const { checkoutRules, quoteRules, idParam, checkoutIdParam, statusRules, pageRules } = require('../middleware/shopValidators');

router.use(protect);
router.get('/quote', requireRole('buyer'), quoteRules, c.quote);
router.post('/checkout', requireRole('buyer'), checkoutRules, c.checkout);
router.get('/checkout/:checkoutId', requireRole('buyer'), checkoutIdParam, c.checkoutSummary);
router.get('/mine', requireRole('buyer'), pageRules, c.mine);
router.get('/seller', requireRole('seller'), pageRules, c.forSeller);
router.get('/:id', idParam, c.getOne);
router.post('/:id/cancel', requireRole('buyer'), idParam, c.cancel);
router.post('/:id/received', requireRole('buyer'), idParam, c.received);
router.patch('/:id/status', requireRole('seller', 'admin'), statusRules, c.setStatus);

module.exports = router;
