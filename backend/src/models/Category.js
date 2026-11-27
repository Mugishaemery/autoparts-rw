// Category (FR12 "manage categories", NFR6 "easy to add new categories").
// The admin adds a category in the dashboard. No code change is needed.
const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true, match: /^[A-Za-z][A-Za-z0-9 ]{1,29}$/ }, // stored on each part
    name: { en: { type: String, required: true, maxlength: 60 }, rw: { type: String, required: true, maxlength: 60 } },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Category', categorySchema);
