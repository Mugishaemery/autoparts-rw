// Mounted at /api/admin (Admin only; the backend checks the role)
const router = require('express').Router();
const c = require('../controllers/adminController');
const { protect, requireRole } = require('../middleware/auth');
const { idParam, pageRules } = require('../middleware/shopValidators');

router.use(protect, requireRole('admin'));
router.get('/analytics', c.analytics);
router.get('/users', pageRules, c.listUsers);
router.patch('/users/:id', idParam, c.updateUser);
router.get('/products', pageRules, c.listProducts);
router.delete('/products/:id', idParam, c.deleteProduct);
router.get('/orders', pageRules, c.listOrders);
router.get('/withdrawals', pageRules, c.listWithdrawals);
router.patch('/withdrawals/:id', idParam, c.updateWithdrawal);
router.get('/categories', c.listCategories);
router.post('/categories', c.createCategory);
router.patch('/categories/:key', c.updateCategory);
router.delete('/categories/:key', c.deleteCategory);

module.exports = router;
