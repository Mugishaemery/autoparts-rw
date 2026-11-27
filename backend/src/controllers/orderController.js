// FR9 (checkout) + FR10 (order management)
const Order = require('../models/Order');
const orders = require('../services/orderService');
const { sendError } = require('../utils/respond');
const { DISTRICTS } = require('../services/pricing');

const page = (req) => {
  const limit = parseInt(req.query.limit, 10) || 10;
  const p = parseInt(req.query.page, 10) || 1;
  return { limit, skip: (p - 1) * limit, page: p };
};

exports.checkout = async (req, res, next) => {
  try {
    const r = await orders.checkout(req.user, req.body);
    if (r.error === 'EMPTY_CART') return sendError(res, 400, 'EMPTY_CART', 'Your cart is empty.', 'Agaseke kawe karimo ubusa.');
    if (r.error === 'STOCK') {
      return sendError(res, 409, 'STOCK', `Not enough stock for "${r.part.name.en}". Please change your cart.`, `Nta bihagije kuri "${r.part.name.rw}". Hindura agaseke kawe.`);
    }
    res.status(201).json({ success: true, checkoutId: r.checkoutId, total: r.total, orders: r.orders });
  } catch (e) { next(e); }
};

// Price preview: subtotal + delivery fee + total for a district (GET /api/orders/quote?district=Musanze)
exports.quote = async (req, res, next) => {
  try {
    if (!DISTRICTS.includes(req.query.district)) return sendError(res, 400, 'VALIDATION_ERROR', 'Choose a district.', 'Hitamo akarere.');
    res.json({ success: true, ...(await orders.quote(req.user._id, req.query.district)) });
  } catch (e) { next(e); }
};

// Buyer: "I received it" (shipped -> delivered). This releases the seller's money.
exports.received = async (req, res, next) => {
  try {
    const r = await orders.advanceStatus(req.user, req.params.id, 'delivered');
    if (r.error === 'NOT_FOUND') return sendError(res, 404, 'NOT_FOUND', 'Order not found.', 'Komande ntiyabonetse.');
    if (r.error) return sendError(res, 409, r.error, 'You can confirm only an order that is out for delivery.', 'Ushobora kwemeza komande iri mu nzira gusa.');
    res.json({ success: true, order: r.order });
  } catch (e) { next(e); }
};

// Unpaid orders of one checkout (used by the payment page, also after a page refresh)
exports.checkoutSummary = async (req, res, next) => {
  try {
    const list = await Order.find({ checkoutId: req.params.checkoutId, buyer: req.user._id }).lean();
    if (!list.length) return sendError(res, 404, 'NOT_FOUND', 'Order not found.', 'Komande ntiyabonetse.');
    const unpaid = list.filter((o) => o.status === 'pending' && o.paymentStatus !== 'paid');
    res.json({ success: true, orders: list, unpaidTotal: unpaid.reduce((n, o) => n + o.totalAmount, 0), allPaid: unpaid.length === 0 });
  } catch (e) { next(e); }
};

// Order history (FR10)
exports.mine = async (req, res, next) => {
  try {
    const { limit, skip, page: p } = page(req);
    const filter = { buyer: req.user._id };
    const [items, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('seller', 'shopName name').lean(),
      Order.countDocuments(filter),
    ]);
    res.json({ success: true, items, total, page: p, pages: Math.ceil(total / limit) });
  } catch (e) { next(e); }
};

// Seller: orders that contain MY parts (FR11 "View orders")
exports.forSeller = async (req, res, next) => {
  try {
    const { limit, skip, page: p } = page(req);
    const filter = { seller: req.user._id, paymentStatus: 'paid' }; // sellers only see PAID orders
    if (req.query.status) filter.status = req.query.status;
    const [items, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('buyer', 'name').lean(),
      Order.countDocuments(filter),
    ]);
    res.json({ success: true, items, total, page: p, pages: Math.ceil(total / limit) });
  } catch (e) { next(e); }
};

// One order: only its buyer, its seller or an admin may see it (others get 404, so ids cannot be guessed)
exports.getOne = async (req, res, next) => {
  try {
    const o = await Order.findById(req.params.id).populate('buyer', 'name').populate('seller', 'shopName name').lean();
    const me = String(req.user._id);
    const allowed = o && (req.user.role === 'admin' || String(o.buyer._id) === me || String(o.seller._id) === me);
    if (!allowed) return sendError(res, 404, 'NOT_FOUND', 'Order not found.', 'Komande ntiyabonetse.');
    res.json({ success: true, order: o });
  } catch (e) { next(e); }
};

exports.cancel = async (req, res, next) => {
  try {
    const r = await orders.cancelOrder(req.user, req.params.id);
    if (r.error === 'NOT_FOUND') return sendError(res, 404, 'NOT_FOUND', 'Order not found.', 'Komande ntiyabonetse.');
    if (r.error === 'PAYMENT_IN_PROGRESS') return sendError(res, 409, r.error, 'A payment is in progress. Wait a moment.', 'Kwishyura biri gukorwa. Tegereza gato.');
    if (r.error) return sendError(res, 409, r.error, 'This order can no longer be cancelled.', 'Iyi komande ntishobora guhagarikwa ukundi.');
    res.json({ success: true, order: r.order });
  } catch (e) { next(e); }
};

exports.setStatus = async (req, res, next) => {
  try {
    const r = await orders.advanceStatus(req.user, req.params.id, req.body.status);
    if (r.error === 'NOT_FOUND') return sendError(res, 404, 'NOT_FOUND', 'Order not found.', 'Komande ntiyabonetse.');
    if (r.error) return sendError(res, 409, r.error, `An order that is "${r.from}" cannot be changed to "${req.body.status}".`, `Komande iri "${r.from}" ntishobora guhinduka "${req.body.status}".`);
    res.json({ success: true, order: r.order });
  } catch (e) { next(e); }
};
