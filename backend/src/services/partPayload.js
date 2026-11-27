// Checks and cleans the form a seller sends to create / edit a part (FR11). PURE function: no database, easy to test.
// It accepts only the exact types we expect, so strange input such as {"$gt": 0} is rejected (NoSQL injection).
const OEM_RX = /^[A-Za-z0-9][A-Za-z0-9 ._/-]{1,39}$/;
const ID_RX = /^[a-f0-9]{24}$/;

const isText = (v, min, max) => typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;
const clean = (v) => v.trim().replace(/[<>]/g, ''); // XSS defence: no HTML tags
const uniqueIds = (arr, max) => [...new Set(arr)].slice(0, max);

exports.cleanPartInput = (b, shops) => {
  const errors = [];
  const data = {};
  if (!b || typeof b !== 'object') return { errors: ['body'], data };

  const name = b.name || {};
  if (isText(name.en, 2, 120) && isText(name.rw, 2, 120)) data.name = { en: clean(name.en), rw: clean(name.rw) };
  else errors.push('name');

  const d = b.description || {};
  data.description = {
    en: typeof d.en === 'string' ? clean(d.en).slice(0, 500) : '',
    rw: typeof d.rw === 'string' ? clean(d.rw).slice(0, 500) : '',
  };

  if (isText(b.category, 1, 30)) data.category = clean(b.category); else errors.push('category');
  if (typeof b.oemNumber === 'string' && OEM_RX.test(b.oemNumber.trim())) data.oemNumber = b.oemNumber.trim().toUpperCase();
  else errors.push('oemNumber');

  if (Number.isInteger(b.price) && b.price >= 1 && b.price <= 100000000) data.price = b.price; else errors.push('price'); // RWF
  if (Number.isInteger(b.stock) && b.stock >= 0 && b.stock <= 100000) data.stock = b.stock; else errors.push('stock');
  if (typeof b.shop === 'string' && shops.includes(b.shop)) data.shop = b.shop; else errors.push('shop');

  if (Array.isArray(b.images) && b.images.length <= 5 && b.images.every((i) => typeof i === 'string' && ID_RX.test(i))) data.images = uniqueIds(b.images, 5);
  else errors.push('images');

  if (Array.isArray(b.vehicleIds) && b.vehicleIds.length >= 1 && b.vehicleIds.length <= 200 && b.vehicleIds.every((i) => typeof i === 'string' && ID_RX.test(i))) data.vehicleIds = uniqueIds(b.vehicleIds, 200);
  else errors.push('vehicleIds');

  return { errors, data };
};
