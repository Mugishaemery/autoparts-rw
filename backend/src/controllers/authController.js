const User = require('../models/User');
const { issueSession, clearSession } = require('../utils/token');
const { sendError } = require('../utils/respond');

// FR1: Register with email + password
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role, language } = req.body;

    const exists = await User.findOne({ email });
    if (exists) return sendError(res, 409, 'EMAIL_EXISTS', 'This email is already registered.', 'Iyi imeri yarakoreshejwe.');

    // Password is hashed automatically by the User model (bcrypt, salt 10).
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'buyer',
      language: language || 'rw',
      isOnboarded: true, // they already chose role + language on the form
    });

    const csrfToken = issueSession(res, user);
    res.status(201).json({ success: true, user: user.toPublic(), csrfToken });
  } catch (err) {
    next(err);
  }
};

// FR1: Login with email + password
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');

    // Same message for "no user" and "wrong password": attackers learn nothing.
    const bad = () => sendError(res, 401, 'BAD_CREDENTIALS', 'Wrong email or password.', 'Imeri cyangwa ijambo ry\'ibanga si byo.');
    if (!user || !user.password) return bad(); // no user, or Google-only account
    if (!user.isActive) return sendError(res, 403, 'BLOCKED', 'Your account is blocked.', 'Konti yawe yarafunzwe.');
    if (!(await user.comparePassword(password))) return bad();

    const csrfToken = issueSession(res, user);
    res.json({ success: true, user: user.toPublic(), csrfToken });
  } catch (err) {
    next(err);
  }
};

exports.logout = (req, res) => {
  clearSession(res);
  res.json({ success: true });
};

// The frontend calls this on every page load to know who is logged in.
exports.me = (req, res) => {
  res.json({ success: true, user: req.user.toPublic(), csrfToken: req.csrf });
};

// FR2: Called by passport after Google says OK. We create OUR OWN session and go back to the frontend.
exports.googleCallback = (req, res) => {
  issueSession(res, req.user);
  const next = req.user.isOnboarded ? '/' : '/onboarding'; // first Google login -> ask Role + Language
  res.redirect(`${process.env.FRONTEND_URL}${next}`);
};

// After first Google login: save Role + Language. Only buyer/seller allowed (never admin).
exports.onboarding = async (req, res, next) => {
  try {
    req.user.role = req.body.role;
    req.user.language = req.body.language;
    req.user.isOnboarded = true;
    await req.user.save();
    res.json({ success: true, user: req.user.toPublic() });
  } catch (err) {
    next(err);
  }
};
