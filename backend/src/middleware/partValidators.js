// Validates query strings and params for the parts/vehicle APIs (NFR2).
// isString() blocks NoSQL tricks like ?category[$ne]=x because that value would be an object.
const { query, param, validationResult } = require('express-validator');
const { SHOPS } = require('../models/Part');
const { sendError } = require('../utils/respond');

const check = (req, res, next) => {
  if (!validationResult(req).isEmpty()) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Please check your search.', 'Reba ibyo washatse.');
  }
  next();
};

exports.listRules = [
  query('q').optional().isString().isLength({ max: 60 }),
  query('category').optional().isString().isLength({ min: 1, max: 30 }),
  query('shop').optional().isString().isIn(SHOPS),
  query('make').optional().isString().isLength({ min: 1, max: 40 }),
  query('minPrice').optional().isInt({ min: 0, max: 100000000 }),
  query('maxPrice').optional().isInt({ min: 0, max: 100000000 }),
  query('vehicleId').optional().isMongoId(),
  query('onlyCompatible').optional().isIn(['true', 'false']),
  query('inStock').optional().isIn(['true', 'false']),
  query('sort').optional().isIn(['newest', 'priceAsc', 'priceDesc', 'rating']),
  query('page').optional().isInt({ min: 1, max: 1000 }),
  query('limit').optional().isInt({ min: 1, max: 24 }),
  check,
];

exports.idRules = [param('id').isMongoId(), query('vehicleId').optional().isMongoId(), check];
exports.fitRules = [param('id').isMongoId(), query('vehicleId').isMongoId(), check];

exports.modelsRules = [query('make').isString().isLength({ min: 1, max: 40 }), check];
exports.yearsRules = [
  query('make').isString().isLength({ min: 1, max: 40 }),
  query('model').isString().isLength({ min: 1, max: 40 }),
  check,
];
