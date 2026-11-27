// Validation for cart, checkout, payment, order status and review requests (NFR2).
const { body, param, query, validationResult } = require('express-validator');
const { sendError } = require('../utils/respond');
const { normalizePhone } = require('../utils/rwPhone');
const { DISTRICTS } = require('../services/pricing');

const check = (req, res, next) => {
  if (!validationResult(req).isEmpty()) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Please check the information you entered.', 'Reba amakuru wanditse.');
  }
  next();
};
const stripTags = (v) => String(v).replace(/[<>]/g, ''); // XSS defence
const validPhone = (v) => !!normalizePhone(v);

exports.idParam = [param('id').isMongoId(), check];
exports.partIdParam = [param('partId').isMongoId(), check];
exports.checkoutIdParam = [param('checkoutId').isUUID(), check];
exports.pageRules = [query('page').optional().isInt({ min: 1, max: 1000 }), query('limit').optional().isInt({ min: 1, max: 50 }), check];

exports.cartAddRules = [body('partId').isMongoId(), body('quantity').optional().isInt({ min: 1, max: 10 }).toInt(), check];
exports.cartSetRules = [param('partId').isMongoId(), body('quantity').isInt({ min: 1, max: 10 }).toInt(), check];

exports.quoteRules = [query('district').isString().isIn(DISTRICTS), check];
exports.checkoutRules = [
  body('district').isString().isIn(DISTRICTS), // decides the delivery fee
  body('deliveryAddress').isString().trim().isLength({ min: 5, max: 200 }).customSanitizer(stripTags),
  body('phone').custom(validPhone),
  check,
];
exports.payRules = [
  body('checkoutId').isUUID(),
  body('provider').optional().isIn(['mtn', 'airtel']),
  body('phone').custom(validPhone), // the PIN is never sent to us: it is typed on the phone prompt
  check,
];
exports.statusRules = [param('id').isMongoId(), body('status').isIn(['shipped', 'delivered']), check];
exports.reviewRules = [
  body('partId').isMongoId(),
  body('rating').isInt({ min: 1, max: 5 }).toInt(),
  body('comment').optional({ values: 'falsy' }).isString().trim().isLength({ max: 500 }).customSanitizer(stripTags),
  check,
];
