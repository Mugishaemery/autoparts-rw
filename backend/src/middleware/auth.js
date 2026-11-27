// protect      = user must be logged in (valid JWT cookie) + CSRF check on changing requests
// requireRole  = user must have one of the allowed roles (role check on the BACKEND, NFR2)
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendError } = require('../utils/respond');

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

exports.protect = async (req, res, next) => {
  const token = req.cookies && req.cookies.token;
  if (!token) return sendError(res, 401, 'NOT_LOGGED_IN', 'Please log in first.', 'Banza winjire.');

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // CSRF protection: for POST/PUT/PATCH/DELETE the frontend must send the secret
    // X-CSRF-Token header. An attacker's website cannot read it, so forged requests fail.
    if (!SAFE_METHODS.includes(req.method) && req.get('X-CSRF-Token') !== decoded.csrf) {
      return sendError(res, 403, 'CSRF_FAILED', 'Security check failed. Please refresh the page.', 'Igenzura ry\'umutekano ryanze. Ongera ufungure urupapuro.');
    }

    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) {
      return sendError(res, 401, 'NOT_LOGGED_IN', 'Account not found or blocked.', 'Konti ntibonetse cyangwa yarafunzwe.');
    }
    req.user = user;
    req.csrf = decoded.csrf;
    next();
  } catch (err) {
    return sendError(res, 401, 'SESSION_EXPIRED', 'Session expired. Please log in again.', 'Igihe cyo kwinjira cyarangiye. Ongera winjire.');
  }
};

exports.requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return sendError(res, 403, 'FORBIDDEN', 'You are not allowed to do this.', 'Ntiwemerewe gukora ibi.');
  }
  next();
};

// optionalAuth = guests may continue; logged-in users are recognised (used by the chatbot).
// If a cookie exists and the request changes data, the CSRF header is still required.
exports.optionalAuth = async (req, res, next) => {
  const token = req.cookies && req.cookies.token;
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!SAFE_METHODS.includes(req.method) && req.get('X-CSRF-Token') !== decoded.csrf) {
      return sendError(res, 403, 'CSRF_FAILED', 'Security check failed. Please refresh the page.', 'Igenzura ry\'umutekano ryanze. Ongera ufungure urupapuro.');
    }
    const user = await User.findById(decoded.id);
    if (user && user.isActive) req.user = user;
    next();
  } catch (err) {
    next(); // bad or expired token = treat as guest
  }
};
