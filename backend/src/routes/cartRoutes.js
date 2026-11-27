// Mounted at /api/cart (Buyer only)
const router = require('express').Router();
const c = require('../controllers/cartController');
const { protect, requireRole } = require('../middleware/auth');
const { cartAddRules, cartSetRules, partIdParam } = require('../middleware/shopValidators');

router.use(protect, requireRole('buyer'));
router.get('/', c.getCart);
router.post('/items', cartAddRules, c.addItem);
router.patch('/items/:partId', cartSetRules, c.setItem);
router.delete('/items/:partId', partIdParam, c.removeItem);

module.exports = router;
