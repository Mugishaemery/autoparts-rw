// FR14: in-platform mobile money payment (MTN MoMo + Airtel Money).
// Flow: 1) buyer enters 078XXXXXXX  2) we send a payment request to the provider
//       3) the buyer approves on the phone (PIN typed THERE)  4) we ask the provider for the result
//       5) we verify the AMOUNT, mark orders paid + confirmed, create the receipt and notifications.
const crypto = require('crypto');
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const { normalizePhone, maskPhone } = require('../utils/rwPhone');
const { getProvider } = require('./payments');
const { amountMatches, receiptNo, orderCode } = require('./orderRules');
const { notify } = require('./notifyService');

const REUSE_MS = 10 * 60 * 1000; // a pending request is reused for 10 minutes (stops double charging)

// What the frontend may see (no secrets, masked phone).
exports.toView = (p) => ({
  id: p._id, checkoutId: p.checkoutId, status: p.status, provider: p.provider, phoneMasked: p.phoneMasked,
  amount: p.amount, currency: p.currency, failureReason: p.failureReason || null, receiptNo: p.receiptNo || null, paidAt: p.paidAt || null,
});

async function markFailed(payment, reason) {
  const claimed = await Payment.findOneAndUpdate({ _id: payment._id, status: 'pending' }, { $set: { status: 'failed', failureReason: reason } }, { new: true });
  if (claimed) await Order.updateMany({ _id: { $in: payment.orders }, status: 'pending' }, { $set: { paymentStatus: 'failed' } });
  return claimed || (await Payment.findById(payment._id));
}

async function markSuccess(payment, txnId) {
  const now = new Date();
  // Only ONE request can win this update, so a double poll cannot confirm the orders twice.
  const claimed = await Payment.findOneAndUpdate(
    { _id: payment._id, status: 'pending' },
    { $set: { status: 'success', providerTxnId: txnId, paidAt: now, receiptNo: receiptNo(now, payment._id) } },
    { new: true }
  );
  if (!claimed) return Payment.findById(payment._id);

  await Order.updateMany(
    { _id: { $in: claimed.orders }, status: 'pending' },
    { $set: { paymentStatus: 'paid', status: 'confirmed' }, $push: { statusHistory: { status: 'confirmed', at: now } } }
  );

  // FR17: notifications (buyer: payment + each order, seller: new paid order)
  await notify(claimed.user, 'payment_success',
    `Payment of ${claimed.amount.toLocaleString('en-US')} RWF received. Receipt ${claimed.receiptNo}.`,
    `Kwishyura ${claimed.amount.toLocaleString('en-US')} RWF byakiriwe. Inyemezabwishyu ${claimed.receiptNo}.`, `/receipt/${claimed._id}`);
  for (const o of await Order.find({ _id: { $in: claimed.orders } })) {
    const code = orderCode(o._id);
    await notify(o.buyer, 'order_confirmed', `Your order #${code} is confirmed.`, `Komande yawe #${code} yemejwe.`, `/orders/${o._id}`);
    await notify(o.seller, 'order_confirmed', `New paid order #${code}. Please prepare it.`, `Komande nshya yishyuwe #${code}. Yitegure.`, `/orders/${o._id}`);
  }
  return claimed;
}

// Asks the provider "what happened?" and updates our records. Safe to call many times.
async function refresh(payment) {
  if (payment.status !== 'pending') return payment;
  let r;
  try {
    r = await getProvider(payment.provider).getStatus({
      reference: payment.providerRef, phoneMasked: payment.phoneMasked, createdAt: payment.createdAt, amount: payment.amount,
    });
  } catch (e) {
    console.error('Provider status error:', e.message);
    return payment; // provider hiccup: keep waiting
  }
  if (r.status === 'FAILED') return markFailed(payment, r.reason || 'REJECTED');
  if (r.status === 'SUCCESSFUL') {
    // NFR2: the backend verifies the amount. A cheaper payment can never confirm a bigger order.
    if (!amountMatches(payment.amount, r.amount)) return markFailed(payment, 'AMOUNT_MISMATCH');
    return markSuccess(payment, r.txnId);
  }
  if (Date.now() - new Date(payment.createdAt).getTime() > REUSE_MS) return markFailed(payment, 'EXPIRED');
  return payment;
}
exports.refresh = refresh;

exports.initiate = async (user, { checkoutId, provider, phone }) => {
  const p = normalizePhone(phone);
  if (!p) return { error: 'BAD_PHONE' };
  const chosen = provider || p.provider;
  if (p.provider !== chosen) return { error: 'PREFIX_MISMATCH' };

  // Already waiting for the customer? Reuse it (never send a second charge for the same checkout).
  const waiting = await Payment.findOne({ checkoutId, user: user._id, status: 'pending' }).sort({ createdAt: -1 });
  if (waiting) {
    const fresh = await refresh(waiting);
    if (fresh.status === 'pending') return { payment: fresh, existing: true };
  }

  // Amount = sum of the unpaid orders of this checkout, calculated on the server.
  const orders = await Order.find({ checkoutId, buyer: user._id, status: 'pending', paymentStatus: { $in: ['unpaid', 'failed'] } });
  if (!orders.length) {
    const paid = await Order.exists({ checkoutId, buyer: user._id, paymentStatus: 'paid' });
    return { error: paid ? 'ALREADY_PAID' : 'NOT_FOUND' };
  }
  const amount = orders.reduce((n, o) => n + o.totalAmount, 0);

  const payment = await Payment.create({
    user: user._id, checkoutId, orders: orders.map((o) => o._id), provider: chosen,
    phoneMasked: maskPhone(p.local), amount, currency: 'RWF', providerRef: crypto.randomUUID(),
  });

  try {
    await getProvider(chosen).requestToPay({
      reference: payment.providerRef, msisdn: p.msisdn, national: p.national, amount,
      message: `AutoParts RW ${orders.map((o) => orderCode(o._id)).join(',')}`,
    });
  } catch (e) {
    console.error('Provider request error:', e.message);
    await markFailed(payment, 'PROVIDER_ERROR');
    return { error: 'PROVIDER_ERROR' };
  }
  return { payment };
};

// Receipt data (FR14: "receipt generated")
exports.buildReceipt = async (payment) => {
  const orders = await Order.find({ _id: { $in: payment.orders } }).populate('seller', 'shopName name').populate('buyer', 'name').lean();
  return {
    receiptNo: payment.receiptNo, paidAt: payment.paidAt, provider: payment.provider, phoneMasked: payment.phoneMasked,
    providerTxnId: payment.providerTxnId, amount: payment.amount, currency: payment.currency,
    buyer: orders[0] ? orders[0].buyer.name : '',
    orders: orders.map((o) => ({
      id: o._id, code: orderCode(o._id), shop: o.seller.shopName || o.seller.name, items: o.items, deliveryAddress: o.deliveryAddress,
      subtotal: o.subtotal === undefined ? o.totalAmount : o.subtotal, deliveryFee: o.deliveryFee || 0, total: o.totalAmount,
    })),
  };
};
