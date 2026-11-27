// Mounted at /api/vehicles
const router = require('express').Router();
const c = require('../controllers/vehicleController');
const { modelsRules, yearsRules } = require('../middleware/partValidators');

router.get('/all', c.all);
router.get('/makes', c.makes);
router.get('/models', modelsRules, c.models);
router.get('/years', yearsRules, c.years);

module.exports = router;
