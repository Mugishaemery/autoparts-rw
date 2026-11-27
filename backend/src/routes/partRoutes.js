// Public routes (anyone can browse). Mounted at /api/parts. Put /meta BEFORE /:id.
const router = require('express').Router();
const c = require('../controllers/partController');
const { listRules, idRules, fitRules } = require('../middleware/partValidators');

router.get('/', listRules, c.listParts);
router.get('/meta', c.meta);
router.get('/summary', c.summary);
router.get('/:id/fit', fitRules, c.fit);
router.get('/:id', idRules, c.getPart);

module.exports = router;
