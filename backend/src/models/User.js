// User: one model for Buyer, Seller and Admin (role field). Works for email login AND Google login.
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, select: false }, // empty for Google-only accounts; hidden by default
    googleId: { type: String, index: true, sparse: true },
    avatar: String,
    phone: String,
    role: { type: String, enum: ['buyer', 'seller', 'admin'], default: 'buyer' },
    language: { type: String, enum: ['rw', 'en'], default: 'rw' }, // Kinyarwanda is the default
    isOnboarded: { type: Boolean, default: false }, // false = Google user who has not chosen role/language yet
    shopName: String, // sellers only
    isActive: { type: Boolean, default: true }, // admin can block a user
  },
  { timestamps: true }
);

// Hash the password with bcrypt (salt rounds = 10) every time it changes.
userSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

// Only send safe fields to the frontend.
userSchema.methods.toPublic = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    avatar: this.avatar,
    role: this.role,
    language: this.language,
    isOnboarded: this.isOnboarded,
  };
};

module.exports = mongoose.model('User', userSchema);
