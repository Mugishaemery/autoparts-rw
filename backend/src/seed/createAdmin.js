// Admin cannot register from the website (security). Run once: npm run seed:admin
// The server also calls ensureAdmin() at start when AUTO_SEED=true.
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

async function ensureAdmin() {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) return 'ADMIN_EMAIL / ADMIN_PASSWORD not set';
  const email = process.env.ADMIN_EMAIL.toLowerCase();
  if (await User.findOne({ email })) return 'Admin already exists';
  await User.create({ name: 'Administrator', email, password: process.env.ADMIN_PASSWORD, role: 'admin', isOnboarded: true });
  return `Admin created: ${email}`;
}

module.exports = { ensureAdmin };

if (require.main === module) {
  (async () => {
    await mongoose.connect(process.env.MONGO_URI);
    console.log(await ensureAdmin());
    await mongoose.disconnect();
  })().catch((e) => { console.error(e); process.exit(1); });
}
