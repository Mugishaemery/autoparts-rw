// Creates the login session: a JWT stored in an httpOnly cookie (JavaScript cannot read it => safe from XSS theft).
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const isProd = process.env.NODE_ENV === 'production';

// Default: the website proxies /api to this backend, so browser and API share ONE origin and SameSite=Lax is enough.
// If you run the backend on a different domain, set COOKIE_SAMESITE=none (needs HTTPS). Safari may block that mode.
// We also use our own CSRF token (see middleware/auth.js).
const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: process.env.COOKIE_SAMESITE || 'lax',
  maxAge: 24 * 60 * 60 * 1000, // 1 day
};

// Puts the JWT in the cookie and returns the CSRF token for the frontend to keep in memory.
exports.issueSession = (res, user) => {
  const csrf = crypto.randomBytes(16).toString('hex');
  const token = jwt.sign({ id: user._id, csrf }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.cookie('token', token, cookieOptions);
  return csrf;
};

exports.clearSession = (res) => {
  const { maxAge, ...opts } = cookieOptions;
  res.clearCookie('token', opts);
};
