// Mounted at /api/notifications (any logged-in user)
const router = require('express').Router();
const c = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');
const { idParam } = require('../middleware/shopValidators');

router.use(protect);
router.get('/', c.list);
router.patch('/read-all', c.readAll);
router.patch('/:id/read', idParam, c.readOne);

module.exports = router;
