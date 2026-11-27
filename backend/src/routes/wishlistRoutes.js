// Mounted at /api/wishlist (Buyer only)
const router = require('express').Router();
const c = require('../controllers/cartController');
const { protect, requireRole } = require('../middleware/auth');
const { partIdParam } = require('../middleware/shopValidators');

router.use(protect, requireRole('buyer'));
router.get('/', c.getWishlist);
router.get('/:partId', partIdParam, c.hasWish);
router.put('/:partId', partIdParam, c.addWish);
router.delete('/:partId', partIdParam, c.removeWish);

module.exports = router;
