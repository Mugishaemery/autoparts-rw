// Mounted at /api/auth  =>  /api/auth/google and /api/auth/google/callback
const router = require('express').Router();
const passport = require('../config/passport');
const c = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rateLimit');
const { registerRules, loginRules, onboardingRules } = require('../middleware/validators');

router.post('/register', registerRules, c.register);
router.post('/login', loginLimiter, loginRules, c.login);
router.post('/logout', c.logout);
router.get('/me', protect, c.me);
router.patch('/onboarding', protect, onboardingRules, c.onboarding);

// If Google is not configured, send the user back to the login page with a message instead of crashing.
const needGoogle = (req, res, next) => (passport.googleConfigured ? next() : res.redirect(`${process.env.FRONTEND_URL || ''}/login?error=google`));

// Step 1: send the browser to Google's consent screen.
// (We use session:false, so no server session. The state parameter is skipped for simplicity.)
router.get('/google', needGoogle, passport.authenticate('google', { scope: ['profile', 'email'], session: false }));

// Step 2: Google sends the user back here with a code. Passport swaps it for the profile.
router.get(
  '/google/callback',
  needGoogle,
  (req, res, next) =>
    passport.authenticate('google', {
      session: false,
      failureRedirect: `${process.env.FRONTEND_URL}/login?error=google`,
    })(req, res, next),
  c.googleCallback
);

module.exports = router;
