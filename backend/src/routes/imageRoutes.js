// Mounted at /api/images (public)
const router = require('express').Router();
const c = require('../controllers/imageController');
const { idParam } = require('../middleware/shopValidators');

router.get('/:id', idParam, c.serve);

module.exports = router;
