// Tests for the pure business rules (no database, no network): phone numbers, order rules, mock payment.
const test = require('node:test');
const assert = require('node:assert');
const { normalizePhone, maskPhone } = require('../src/utils/rwPhone');
const rules = require('../src/services/orderRules');
const mock = require('../src/services/payments/mockProvider');

test('phone: accepts the usual Rwanda formats', () => {
  for (const v of ['0781234567', '781234567', '250781234567', '+250 781 234 567', '078-123-4567']) {
    const p = normalizePhone(v);
    assert.equal(p.local, '0781234567', v);
    assert.equal(p.msisdn, '250781234567');
    assert.equal(p.provider, 'mtn');
  }
});

test('phone: provider is decided by the prefix (MTN 078/079, Airtel 072/073)', () => {
  assert.equal(normalizePhone('0791234567').provider, 'mtn');
  assert.equal(normalizePhone('0721234567').provider, 'airtel');
  assert.equal(normalizePhone('0731234567').provider, 'airtel');
});

test('phone: rejects wrong numbers and attack strings', () => {
  for (const v of ['', '12345', '0771234567', '07812345', '07812345678', 'abc', '078123456a', { $gt: '' }, null, undefined]) {
    assert.equal(normalizePhone(v), null, String(v));
  }
});

test('phone: masking keeps only 6 digits', () => {
  assert.equal(maskPhone('0781234567'), '078****567');
});

test('order rules: who may move an order (delivered releases the seller money)', () => {
  assert.ok(rules.canMove('seller', 'confirmed', 'shipped'));
  assert.ok(!rules.canMove('seller', 'shipped', 'delivered'), 'a seller can NOT mark delivered (it releases their own money)');
  assert.ok(rules.canMove('admin', 'confirmed', 'shipped'));
  assert.ok(rules.canMove('admin', 'shipped', 'delivered'));
  assert.ok(rules.canMove('buyer', 'shipped', 'delivered'), 'the buyer can confirm receipt');
  assert.ok(!rules.canMove('buyer', 'confirmed', 'delivered'), 'cannot confirm before it is out for delivery');
  assert.ok(!rules.canMove('admin', 'pending', 'shipped'), 'unpaid orders cannot ship');
  assert.ok(!rules.canMove('admin', 'confirmed', 'delivered'), 'no skipping');
  assert.ok(!rules.canMove('admin', 'delivered', 'shipped'), 'no going back');
  assert.ok(!rules.canMove('buyer', 'cancelled', 'delivered'));
  assert.ok(!rules.canMove('nobody', 'confirmed', 'shipped'));
});

test('order rules: cart lines are grouped into one order per seller', () => {
  const lines = [{ part: { seller: 's1' }, quantity: 1 }, { part: { seller: 's2' }, quantity: 2 }, { part: { seller: 's1' }, quantity: 1 }];
  const g = rules.groupBySeller(lines);
  assert.deepEqual(Object.keys(g).sort(), ['s1', 's2']);
  assert.equal(g.s1.length, 2);
});

test('payment: amount must match exactly (NFR2)', () => {
  assert.ok(rules.amountMatches(56000, 56000));
  assert.ok(rules.amountMatches(56000, '56000'));
  assert.ok(!rules.amountMatches(56000, 5600), 'a smaller payment is rejected');
  assert.ok(!rules.amountMatches(56000, 0));
  assert.ok(rules.amountMatches(56000, undefined), 'provider gave no amount: nothing to compare');
});

test('codes: order code and receipt number', () => {
  assert.equal(rules.orderCode('65f1a2b3c4d5e6f7a8b9c0d1'), 'B9C0D1');
  assert.equal(rules.receiptNo('2026-11-25T10:00:00Z', '65f1a2b3c4d5e6f7a8b9c0d1'), 'RCP-20261125-B9C0D1');
});

test('mock mobile money: pending first, then success; numbers ending 00 fail', async () => {
  process.env.MOCK_PAY_DELAY_MS = '4000';
  const base = { amount: 1000, reference: 'abcdef12-0000' };
  assert.equal((await mock.getStatus({ ...base, phoneMasked: '078****123', createdAt: new Date() })).status, 'PENDING');
  const old = new Date(Date.now() - 10000);
  const ok = await mock.getStatus({ ...base, phoneMasked: '078****123', createdAt: old });
  assert.equal(ok.status, 'SUCCESSFUL');
  assert.equal(ok.amount, 1000);
  const bad = await mock.getStatus({ ...base, phoneMasked: '078****100', createdAt: old });
  assert.deepEqual([bad.status, bad.reason], ['FAILED', 'INSUFFICIENT_FUNDS']);
});

// ---------- Part 6 rules ----------
const { cleanPartInput } = require('../src/services/partPayload');
const { fillDays } = require('../src/services/statsUtil');
const { detectType } = require('../src/utils/imageType');

const SHOPS = ['Nyabugogo', 'Remera', 'Kicukiro'];
const id24 = 'a'.repeat(24);
const goodPart = () => ({
  name: { en: 'Oil filter', rw: 'Akayunguruzo' }, description: { en: 'x', rw: 'y' }, category: 'Filters',
  oemNumber: ' 90915-yzze1 ', price: 4500, stock: 10, shop: 'Remera', images: [id24], vehicleIds: [id24],
});

test('part form: a good form passes and is cleaned', () => {
  const { errors, data } = cleanPartInput({ ...goodPart(), name: { en: '  <b>Oil</b> filter ', rw: 'Akayunguruzo' } }, SHOPS);
  assert.deepEqual(errors, []);
  assert.equal(data.name.en, 'bOil/b filter'); // angle brackets removed
  assert.equal(data.oemNumber, '90915-YZZE1');
});

test('part form: bad values are rejected field by field', () => {
  const bad = { ...goodPart(), price: 0, stock: -1, shop: 'Kigali', category: '', oemNumber: '<x>', images: ['nope'], vehicleIds: [], name: { en: 'a', rw: 'b' } };
  const { errors } = cleanPartInput(bad, SHOPS);
  assert.deepEqual(errors.sort(), ['category', 'images', 'name', 'oemNumber', 'price', 'shop', 'stock', 'vehicleIds'].sort());
});

test('part form: strings for numbers and NoSQL objects are rejected', () => {
  const { errors } = cleanPartInput({ ...goodPart(), price: '4500', stock: { $gt: 0 }, category: { $ne: 'x' }, vehicleIds: [{ $ne: 1 }] }, SHOPS);
  for (const f of ['price', 'stock', 'category', 'vehicleIds']) assert.ok(errors.includes(f), f);
  assert.deepEqual(cleanPartInput(null, SHOPS).errors, ['body']);
});

test('stats: last 30 days are filled with zeros', () => {
  const end = new Date('2026-11-25T12:00:00Z');
  const days = fillDays([{ _id: '2026-11-25', total: 5000, orders: 2 }, { _id: '2026-11-01', total: 100, orders: 1 }], 30, end);
  assert.equal(days.length, 30);
  assert.equal(days[29].date, '2026-11-25');
  assert.equal(days[29].total, 5000);
  assert.equal(days[0].date, '2026-10-27');
  assert.equal(days[10].total, 0);
  assert.equal(days.find((d) => d.date === '2026-11-01').total, 100);
});

test('upload: the real image type is read from the bytes (not from the file name)', () => {
  const pad = Buffer.alloc(16);
  assert.equal(detectType(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), pad])), 'image/jpeg');
  assert.equal(detectType(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), pad])), 'image/png');
  assert.equal(detectType(Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), pad])), 'image/webp');
  assert.equal(detectType(Buffer.from('GIF89a......................')), null);
  assert.equal(detectType(Buffer.from('<?php echo 1; ?> hello world')), null);
  assert.equal(detectType(Buffer.alloc(3)), null);
});

// ---------- Delivery fee and 5% commission ----------
const pricing = require('../src/services/pricing');

test('pricing: 30 districts, 3 in Kigali', () => {
  assert.equal(pricing.DISTRICTS.length, 30);
  assert.deepEqual(pricing.PROVINCES.Kigali, ['Gasabo', 'Kicukiro', 'Nyarugenge']);
});

test('pricing: delivery fee depends on the district', () => {
  delete process.env.DELIVERY_FEE_KIGALI; delete process.env.DELIVERY_FEE_OTHER;
  assert.equal(pricing.deliveryFeePerShop('Kicukiro'), 2000);
  assert.equal(pricing.deliveryFeePerShop('Musanze'), 5000);
  process.env.DELIVERY_FEE_OTHER = '7000';
  assert.equal(pricing.deliveryFeePerShop('Rubavu'), 7000);
  process.env.DELIVERY_FEE_OTHER = 'abc'; // wrong setting: use the default
  assert.equal(pricing.deliveryFeePerShop('Rubavu'), 5000);
  delete process.env.DELIVERY_FEE_OTHER;
});

test('pricing: 5% commission is on the PARTS only, never on the delivery fee', () => {
  delete process.env.COMMISSION_RATE;
  const o = pricing.priceOrder(100000, 'Gasabo', pricing.commissionRate());
  assert.equal(o.subtotal, 100000);
  assert.equal(o.deliveryFee, 2000);
  assert.equal(o.totalAmount, 102000);       // what the buyer pays
  assert.equal(o.commissionAmount, 5000);    // 5% of 100,000 (NOT of 102,000)
  assert.equal(o.sellerNet, 95000);          // what the seller earns
  assert.equal(o.commissionAmount + o.sellerNet, o.subtotal, 'seller + platform = parts price, delivery fee is separate');
});

test('pricing: rounding and settings', () => {
  assert.equal(pricing.commissionOf(4500, 0.05), 225);
  assert.equal(pricing.commissionOf(9990, 0.05), 500); // 499.5 rounds to 500
  process.env.COMMISSION_RATE = '0.1';
  assert.equal(pricing.commissionRate(), 0.1);
  process.env.COMMISSION_RATE = '5';   // a mistake (500%): ignored
  assert.equal(pricing.commissionRate(), 0.05);
  delete process.env.COMMISSION_RATE;
});
