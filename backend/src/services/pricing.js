// Money rules in ONE place (pure functions, no database), so they are easy to test and to change.
//  - Delivery fee: depends on the buyer's district (Kigali or outside Kigali). It is charged for EACH shop,
//    because every shop ships its parts separately. The fee goes 100% to the platform / driver.
//  - Commission: COMMISSION_RATE (default 5%) of the PARTS price only. Never on the delivery fee.
//  - Amounts below are PLACEHOLDERS. Set DELIVERY_FEE_KIGALI / DELIVERY_FEE_OTHER (RWF) in the environment.

const PROVINCES = {
  Kigali: ['Gasabo', 'Kicukiro', 'Nyarugenge'],
  Northern: ['Burera', 'Gakenke', 'Gicumbi', 'Musanze', 'Rulindo'],
  Southern: ['Gisagara', 'Huye', 'Kamonyi', 'Muhanga', 'Nyamagabe', 'Nyanza', 'Nyaruguru', 'Ruhango'],
  Eastern: ['Bugesera', 'Gatsibo', 'Kayonza', 'Kirehe', 'Ngoma', 'Nyagatare', 'Rwamagana'],
  Western: ['Karongi', 'Ngororero', 'Nyabihu', 'Nyamasheke', 'Rubavu', 'Rusizi', 'Rutsiro'],
};
exports.PROVINCES = PROVINCES;
exports.DISTRICTS = Object.values(PROVINCES).flat(); // all 30 districts of Rwanda

const whole = (name, fallback) => {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? n : fallback;
};

// Fee for ONE delivery (one shop) to this district
exports.deliveryFeePerShop = (district) =>
  PROVINCES.Kigali.includes(district) ? whole('DELIVERY_FEE_KIGALI', 2000) : whole('DELIVERY_FEE_OTHER', 5000);

exports.commissionRate = () => {
  const raw = process.env.COMMISSION_RATE;
  if (raw === undefined || raw === '') return 0.05;
  const r = Number(raw);
  return r >= 0 && r < 1 ? r : 0.05;
};

exports.minWithdrawal = () => whole('MIN_WITHDRAWAL', 1000); // RWF

exports.commissionOf = (subtotal, rate) => Math.round(subtotal * rate);

// Everything we store on one order. `subtotal` = parts only.
exports.priceOrder = (subtotal, district, rate) => {
  const deliveryFee = exports.deliveryFeePerShop(district);
  const commissionAmount = exports.commissionOf(subtotal, rate);
  return { subtotal, deliveryFee, totalAmount: subtotal + deliveryFee, commissionRate: rate, commissionAmount, sellerNet: subtotal - commissionAmount };
};
