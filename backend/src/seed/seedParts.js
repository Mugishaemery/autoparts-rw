// Loads categories, vehicles, 3 demo sellers, 30 sample parts and the compatibility links.
// Run:  npm run seed:parts            (only if there are no parts yet)
//       npm run seed:parts -- --reset (wipes Parts, Vehicles, Compatibility first)
// The server also calls seedAll() at start when AUTO_SEED=true (handy for the first Railway deploy).
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Part = require('../models/Part');
const Category = require('../models/Category');
const Compatibility = require('../models/Compatibility');
const { vehicles, sellers, parts, categories } = require('./data');

// 'corolla' matches 'corolla-1', 'corolla-2'...; 'corolla-2' matches only itself.
const matches = (key, rule) => key === rule || key.startsWith(rule + '-');

async function seedAll({ reset = false } = {}) {
  // Categories: add the missing ones (never overwrite what the admin changed)
  for (const c of categories) await Category.updateOne({ key: c.key }, { $setOnInsert: c }, { upsert: true });

  if (!reset && (await Part.countDocuments()) > 0) return { skipped: true };
  if (!process.env.SEED_SELLER_PASSWORD) throw new Error('Set SEED_SELLER_PASSWORD in the environment first.');

  await Promise.all([Part.deleteMany({}), Vehicle.deleteMany({}), Compatibility.deleteMany({})]);

  // 1) Demo sellers (one per shop)
  const sellerByShop = {};
  for (const s of sellers) {
    let user = await User.findOne({ email: s.email });
    if (!user) {
      user = await User.create({
        name: s.name, email: s.email, password: process.env.SEED_SELLER_PASSWORD,
        role: 'seller', shopName: s.shopName, isOnboarded: true,
      });
    }
    sellerByShop[s.shop] = user;
  }

  // 2) Vehicles (insertMany keeps the order, so index i = vehicles[i])
  const vehicleDocs = await Vehicle.insertMany(vehicles.map(({ key, ...v }) => v));

  // 3) Parts + 4) compatibility links (the many-to-many table)
  const links = [];
  for (const { compat, ...data } of parts) {
    const part = await Part.create({ ...data, seller: sellerByShop[data.shop]._id });
    vehicles.forEach((v, i) => {
      if (compat.some((rule) => matches(v.key, rule))) links.push({ part: part._id, vehicle: vehicleDocs[i]._id });
    });
  }
  await Compatibility.insertMany(links);
  return { vehicles: vehicleDocs.length, parts: parts.length, links: links.length };
}

module.exports = { seedAll };

if (require.main === module) {
  (async () => {
    await mongoose.connect(process.env.MONGO_URI);
    const r = await seedAll({ reset: process.argv.includes('--reset') });
    console.log(r.skipped ? 'Parts already exist. Use --reset to wipe and reseed the sample data.' : `Seeded: ${r.vehicles} vehicles, ${r.parts} parts, ${r.links} compatibility links`);
    await mongoose.disconnect();
  })().catch((e) => { console.error(e); process.exit(1); });
}
