// Google OAuth 2.0 with passport-google-oauth20.
// Google gives us: Name, Email, Photo, Google ID. Keys are ONLY in backend environment variables.
const passport = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const User = require('../models/User');

// Without Google keys (for example on your own computer) the server still starts; only the Google button is disabled.
const googleConfigured = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_CALLBACK_URL);

if (googleConfigured) passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL, // Railway URL, not localhost
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails && profile.emails[0] && profile.emails[0].value;
        const verified = profile._json && profile._json.email_verified;
        if (!email || !verified) return done(null, false); // we only trust verified Google emails

        // 1) Already signed in with Google before?
        let user = await User.findOne({ googleId: profile.id });

        // 2) Same email registered with password? Link Google to that account (login).
        if (!user) user = await User.findOne({ email: email.toLowerCase() });
        if (user) {
          if (!user.isActive) return done(null, false);
          if (!user.googleId) {
            user.googleId = profile.id;
            if (!user.avatar) user.avatar = profile.photos && profile.photos[0] && profile.photos[0].value;
            await user.save();
          }
          return done(null, user);
        }

        // 3) New person: auto-create a Buyer account. They choose Role + Language on first login.
        user = await User.create({
          name: profile.displayName,
          email,
          googleId: profile.id,
          avatar: profile.photos && profile.photos[0] && profile.photos[0].value,
          role: 'buyer',
          isOnboarded: false,
        });
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }
  )
);

passport.googleConfigured = googleConfigured;
module.exports = passport;
