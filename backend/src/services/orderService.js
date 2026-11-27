// Checkout, cancel and status changes. The BACKEND decides prices, totals and stock. The browser only sends the address.
const crypto = require('crypto');
const Part = require('../models/Part');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const { Cart } = require('../models/Cart');
const { groupBySeller, canMove, orderCode } = require('./orderRules');
const { priceOrder, deliveryFeePerShop, commissionRate } = require('./pricing');
const { notify } = require('./notifyService');

// Puts reserved stock back: [{ part, quantity }]
const restock = (items) =>
  Promise.all(items.map((i) => Part.updateOne({ _id: i.part }, { $inc: { stock: i.quantity } })));

// FR9: Cart -> orders (one per seller).
// Price preview for the checkout page (same maths as checkout, but nothing is saved).
exports.quote = async (userId, district) => {
  const cart = await Cart.findOne({ user: userId }).populate('items.part', 'price seller');
  const lines = ((cart && cart.items) || []).filter((l) => l.part);
  const groups = groupBySeller(lines);
  const shops = Object.keys(groups).length;
  const subtotal = lines.reduce((n, l) => n + l.part.price * l.quantity, 0);
  const perShop = deliveryFeePerShop(district);
  return { subtotal, shops, perShop, deliveryFee: perShop * shops, total: subtotal + perShop * shops };
};

exports.checkout = async (user, { deliveryAddress, phone, district }) => {
  const cart = await Cart.findOne({ user: user._id }).populate('items.part');
  const lines = ((cart && cart.items) || []).filter((l) => l.part);
  if (!lines.length) return { error: 'EMPTY_CART' };

  // Reserve stock ONE PART AT A TIME with a safe condition (stock >= quantity).
  // If two buyers race for the last item, only one succeeds, so stock can never go below 0.
  const reserved = [];
  for (const l of lines) {
    const r = await Part.updateOne({ _id: l.part._id, stock: { $gte: l.quantity } }, { $inc: { stock: -l.quantity } });
    if (r.modifiedCount !== 1) {
      await restock(reserved); // give back what we already took
      return { error: 'STOCK', part: l.part };
    }
    reserved.push({ part: l.part._id, quantity: l.quantity });
  }

  const checkoutId = crypto.randomUUID();
  const now = new Date();
  try {
    const orders = await Promise.all(
      Object.entries(groupBySeller(lines)).map(([sellerId, ls]) =>
        Order.create({
          checkoutId, buyer: user._id, seller: sellerId, deliveryAddress, phone, district,
          items: ls.map((l) => ({ part: l.part._id, name: l.part.name, price: l.part.price, quantity: l.quantity })),
          // subtotal (parts), delivery fee, total, 5% commission on the PARTS only, and the seller's net
          ...priceOrder(ls.reduce((n, l) => n + l.part.price * l.quantity, 0), district, commissionRate()),
          statusHistory: [{ status: 'pending', at: now }],
        })
      )
    );
    cart.items = [];
    await cart.save();
    return { checkoutId, orders, total: orders.reduce((n, o) => n + o.totalAmount, 0) };
  } catch (e) {
    await restock(reserved); // something failed: nothing stays reserved
    throw e;
  }
};

// Buyer cancels an order that is NOT paid yet. Stock goes back to the shop.
exports.cancelOrder = async (user, orderId) => {
  const order = await Order.findOne({ _id: orderId, buyer: user._id });
  if (!order) return { error: 'NOT_FOUND' };
  if (order.status !== 'pending' || order.paymentStatus === 'paid') return { error: 'CANNOT_CANCEL' };
  if (await Payment.exists({ orders: order._id, status: 'pending' })) return { error: 'PAYMENT_IN_PROGRESS' };

  // Claim the cancel with a condition, so two clicks cannot restock twice.
  const claimed = await Order.findOneAndUpdate(
    { _id: order._id, status: 'pending' },
    { $set: { status: 'cancelled' }, $push: { statusHistory: { status: 'cancelled', at: new Date() } } },
    { new: true }
  );
  if (!claimed) return { error: 'CANNOT_CANCEL' };
  await restock(order.items);
  return { order: claimed };
};

// Moves a PAID order forward. Who may do which step is decided by canMove() in orderRules.js.
exports.advanceStatus = async (actor, orderId, to) => {
  const order = await Order.findById(orderId);
  if (!order) return { error: 'NOT_FOUND' };
  const mine = (actor.role === 'seller' && String(order.seller) === String(actor._id)) || (actor.role === 'buyer' && String(order.buyer) === String(actor._id));
  if (actor.role !== 'admin' && !mine) return { error: 'NOT_FOUND' }; // not your order: pretend it does not exist
  if (!canMove(actor.role, order.status, to)) return { error: 'BAD_TRANSITION', from: order.status };

  const now = new Date();
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status }, // fails if someone changed it at the same moment
    { $set: { status: to, ...(to === 'delivered' ? { deliveredAt: now } : {}) }, $push: { statusHistory: { status: to, at: now } } },
    { new: true }
  );
  if (!updated) return { error: 'BAD_TRANSITION', from: order.status };

  const code = orderCode(order._id);
  if (to === 'shipped') {
    await notify(order.buyer, 'order_shipped', `Your order #${code} is out for delivery.`, `Komande yawe #${code} iri mu nzira.`, `/orders/${order._id}`);
  } else {
    await notify(order.buyer, 'order_delivered', `Your order #${code} was delivered.`, `Komande yawe #${code} yatanzwe.`, `/orders/${order._id}`);
    // Delivery confirmed: the seller's money is now released (their balance is calculated from delivered orders)
    await notify(order.seller, 'order_delivered',
      `Order #${code} delivered. ${order.sellerNet.toLocaleString('en-US')} RWF is now available to withdraw.`,
      `Komande #${code} yatanzwe. ${order.sellerNet.toLocaleString('en-US')} RWF ushobora kuyikuramo ubu.`, '/seller');
  }
  return { order: updated };
};
