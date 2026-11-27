// Input validation (NFR2). Rules run first; if something is wrong we stop here.
// Using isEmail/isString also blocks NoSQL injection like {"$gt": ""} in the email/password fields.
const { body, validationResult } = require('express-validator');
const { sendError } = require('../utils/respond');

const check = (req, res, next) => {
  if (!validationResult(req).isEmpty()) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Please check the information you entered.', 'Reba amakuru wanditse.');
  }
  next();
};

// Remove < and > so HTML/script tags cannot be saved in names (XSS defence).
const stripTags = (v) => String(v).replace(/[<>]/g, '');

exports.registerRules = [
  body('name').isString().trim().isLength({ min: 2, max: 60 }).customSanitizer(stripTags),
  body('email').isString().isEmail().normalizeEmail(),
  body('password').isString().isLength({ min: 8, max: 72 }),
  body('role').optional().isIn(['buyer', 'seller']), // admin can NEVER be chosen here
  body('language').optional().isIn(['rw', 'en']),
  check,
];

exports.loginRules = [
  body('email').isString().isEmail().normalizeEmail(),
  body('password').isString().notEmpty().isLength({ max: 72 }),
  check,
];

exports.onboardingRules = [
  body('role').isIn(['buyer', 'seller']),
  body('language').isIn(['rw', 'en']),
  check,
];
