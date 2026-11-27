// Tests the PartBot dialogue manager WITHOUT a database (models are replaced by small fake data).
// It uses the REAL AI service for understanding, so start it first:
//   cd ai-service && EMBEDDER=histogram python -c "from app import app; app.run(port=5001)"
//   AI_SERVICE_URL=http://127.0.0.1:5001 npm test
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');

if (!process.env.AI_SERVICE_URL) {
  test('chat flow (skipped: set AI_SERVICE_URL)', { skip: true }, () => {});
  return;
}

// ---- fake data ----
const PARTS = [
  { _id: 'p1', name: { en: 'Front brake pad set', rw: 'Amapadi ya feri y\'imbere' }, category: 'Brakes', price: 28000, stock: 30, oemNumber: 'A1', shop: 'Nyabugogo' },
  { _id: 'p2', name: { en: 'Front brake pad set', rw: 'Amapadi ya feri y\'imbere' }, category: 'Brakes', price: 30000, stock: 22, oemNumber: 'A2', shop: 'Remera' },
  { _id: 'p3', name: { en: 'Oil filter', rw: 'Akayunguruzo k\'amavuta ya moteri' }, category: 'Filters', price: 4500, stock: 80, oemNumber: 'A3', shop: 'Nyabugogo' },
  { _id: 'p4', name: { en: 'Car battery 12V 45Ah', rw: 'Batiri y\'imodoka 12V 45Ah' }, category: 'Electrical', price: 95000, stock: 15, oemNumber: 'A4', shop: 'Nyabugogo' },
];
const VEHICLES = [
  { _id: 'vFit', make: 'Honda', model: 'Fit', yearFrom: 2009, yearTo: 2013 },
  { _id: 'vCor', make: 'Toyota', model: 'Corolla', yearFrom: 2009, yearTo: 2013 },
];
const FITS = { vFit: ['p2'], vCor: ['p1', 'p3'] };
const ORDERS = [{ _id: 'aaaaaaaaaaaaaaaaaaaa1234', status: 'shipped', totalAmount: 56000, paymentStatus: 'paid' }];
const cartCalls = [];

const matchPart = (p, f) => {
  if (f.category && p.category !== f.category) return false;
  if (f.$or && !f.$or.some((c) => Object.entries(c).some(([k, rx]) => rx.test(k === 'name.en' ? p.name.en : p.name.rw)))) return false;
  if (f._id) {
    if (typeof f._id === 'string') return p._id === f._id;
    if (f._id.$in && !f._id.$in.includes(p._id)) return false;
    if (f._id.$ne && p._id === f._id.$ne) return false;
  }
  return true;
};
const chain = (rows) => { const c = { sort: () => c, limit: (n) => { rows = rows.slice(0, n); return c; }, populate: () => c, lean: async () => rows }; return c; };

const stub = (rel, exports) => { const p = require.resolve(path.join('..', 'src', rel)); require.cache[p] = { id: p, filename: p, loaded: true, exports }; };
stub('models/Part.js', { find: (f) => chain(PARTS.filter((p) => matchPart(p, f))) });
stub('models/Vehicle.js', {
  findOne: (f) => ({ lean: async () => VEHICLES.find((v) => f.model.test(v.model) && v.yearFrom <= f.yearFrom.$lte && v.yearTo >= f.yearTo.$gte) || null }),
  findById: (id) => ({ lean: async () => VEHICLES.find((v) => v._id === id) || null }),
});
stub('models/Order.js', { find: () => chain(ORDERS) });
stub('services/compatibilityService.js', { partIdsForVehicle: async (v) => FITS[v] || [] });
stub('services/cartService.js', {
  addToCart: async (u, partId, qty) => { cartCalls.push({ u, partId, qty }); const part = PARTS.find((p) => p._id === partId); return { part, quantity: qty, capped: false }; },
});

const { chat } = require('../src/controllers/chatController');

// Calls the controller like Express would and returns the JSON it sent.
const ask = (body, user) => new Promise((resolve, reject) => {
  chat({ body, user }, { json: resolve }, reject);
});

test('symptom without vehicle: explains and suggests brake parts (EN)', async () => {
  const r = await ask({ message: 'my brakes squeak when I stop', language: 'en' });
  assert.equal(r.intent, 'find_by_symptom');
  assert.match(r.reply, /worn/i);
  assert.ok(r.suggestions.length >= 1 && r.suggestions.every((s) => s.category === 'Brakes'));
  assert.equal(r.suggestions[0].fits, null);
});

test('symptom in Kinyarwanda replies in Kinyarwanda', async () => {
  const r = await ask({ message: 'feri zirasakuza', language: 'rw' });
  assert.equal(r.language, 'rw');
  assert.match(r.reply, /Feri zisakuza/);
});

test('FR5 in chat: brake pads vs Honda Fit 2010 -> one FITS, one DOES NOT FIT', async () => {
  const r = await ask({ message: 'does this brake pad fit my Honda Fit 2010', language: 'en' });
  assert.equal(r.intent, 'check_compat');
  const byId = Object.fromEntries(r.suggestions.map((s) => [s.partId, s.fits]));
  assert.equal(byId.p2, true);
  assert.equal(byId.p1, false);
});

test('compatibility asks for the year when it is missing', async () => {
  const r = await ask({ message: 'does the oil filter fit my Toyota Corolla', language: 'en' });
  assert.match(r.reply, /Which year/);
});

test('vehicle chosen on the website (context) is used', async () => {
  const r = await ask({ message: 'oil filter', language: 'en', vehicleId: 'vCor' });
  assert.equal(r.suggestions[0].partId, 'p3');
  assert.equal(r.suggestions[0].fits, true);
});

test('add to cart needs login', async () => {
  const r = await ask({ message: 'add oil filter to cart', language: 'en' });
  assert.match(r.reply, /log in/i);
  assert.equal(cartCalls.length, 0);
});

test('add to cart works for a logged-in user (one match)', async () => {
  const r = await ask({ message: 'add 2 oil filter to cart', language: 'en' }, { _id: 'u1' });
  assert.equal(cartCalls.at(-1).partId, 'p3');
  assert.equal(cartCalls.at(-1).qty, 2);
  assert.match(r.reply, /Added to your cart/);
});

test('add to cart button action', async () => {
  const r = await ask({ action: { type: 'add_to_cart', partId: 'p4', quantity: 1 }, language: 'rw' }, { _id: 'u1' });
  assert.match(r.reply, /Byashyizwe mu gaseke/);
});

test('track order (Kinyarwanda)', async () => {
  const r = await ask({ message: 'komande yanjye iri he?', language: 'rw' }, { _id: 'u1' });
  assert.match(r.reply, /Komande #AA1234: Yoherejwe/);
});

test('guest cannot track orders', async () => {
  const r = await ask({ message: 'track my order', language: 'en' });
  assert.match(r.reply, /log in/i);
});
