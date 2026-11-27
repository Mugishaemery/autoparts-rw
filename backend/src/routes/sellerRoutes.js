// Mounted at /api/seller (Seller only; the backend checks the role)
const router = require('express').Router();
const c = require('../controllers/sellerController');
const img = require('../controllers/imageController');
const { protect, requireRole } = require('../middleware/auth');
const { singleImage } = require('../middleware/upload');
const { uploadLimiter } = require('../middleware/rateLimit');
const { idParam, pageRules } = require('../middleware/shopValidators');

router.use(protect, requireRole('seller'));
router.get('/stats', c.stats);
router.get('/earnings', c.earnings);
router.get('/withdrawals', pageRules, c.listWithdrawals);
router.post('/withdrawals', c.requestWithdrawal);
router.get('/parts', pageRules, c.listParts);
router.post('/parts', c.createPart);
router.get('/parts/:id', idParam, c.getPart);
router.put('/parts/:id', idParam, c.updatePart);
router.patch('/parts/:id/stock', idParam, c.setStock);
router.delete('/parts/:id', idParam, c.removePart);
router.post('/uploads', uploadLimiter, singleImage('image'), img.upload);

module.exports = router;
