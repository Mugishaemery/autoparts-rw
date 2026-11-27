const { body, validationResult } = require('express-validator');
const { sendError } = require('../utils/respond');

const check = (req, res, next) => {
  if (!validationResult(req).isEmpty()) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Please check your message.', 'Reba ubutumwa bwawe.');
  }
  next();
};

exports.chatRules = [
  // Either a text message OR an action (button) must be sent.
  body('message').if(body('action').not().exists()).isString().trim().isLength({ min: 1, max: 300 }),
  body('language').optional().isIn(['rw', 'en']),
  body('vehicleId').optional({ values: 'falsy' }).isMongoId(),
  body('context.lastPartId').optional({ values: 'falsy' }).isMongoId(),
  body('action.type').optional().equals('add_to_cart'),
  body('action.partId').if(body('action').exists()).isMongoId(),
  body('action.quantity').optional().isInt({ min: 1, max: 10 }),
  check,
];

exports.identifyRules = [body('vehicleId').optional({ values: 'falsy' }).isMongoId(), check];
