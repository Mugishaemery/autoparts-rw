// Mounted at /api/reviews
const router = require('express').Router();
const c = require('../controllers/reviewController');
const { protect, requireRole } = require('../middleware/auth');
const { reviewRules, partIdParam, pageRules } = require('../middleware/shopValidators');

router.get('/part/:partId', partIdParam, pageRules, c.listForPart); // public
router.get('/can-review/:partId', protect, requireRole('buyer'), partIdParam, c.canReview);
router.post('/', protect, requireRole('buyer'), reviewRules, c.create);

module.exports = router;
