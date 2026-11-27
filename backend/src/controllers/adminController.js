// FR12: Admin dashboard API: analytics, users, products, orders, categories. Admin only (see routes).
const User = require('../models/User');
const Part = require('../models/Part');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Category = require('../models/Category');
const Withdrawal = require('../models/Withdrawal');
const { notify } = require('../services/notifyService');
const { deletePart } = require('../services/partService');
const { fillDays } = require('../services/statsUtil');
const { sendError } = require('../utils/respond');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const paging = (req) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  return { limit, page, skip: (page - 1) * limit };
};
const asString = (v) => (typeof v === 'string' ? v : '');
const notFound = (res) => sendError(res, 404, 'NOT_FOUND', 'Not found.', 'Ntibyabonetse.');

// ---------- analytics ----------
exports.analytics = async (req, res, next) => {
  try {
    const paid = { paymentStatus: 'paid', status: { $ne: 'cancelled' } };
    const since30 = new Date(Date.now() - 30 * 24 * 3600 * 1000);
    const since7 = new Date(Date.now() - 7 * 24 * 3600 * 1000);

    const [roles, parts, byStatus, revenue, byDay, topParts, newUsers, payments, commission, delivery, payouts] = await Promise.all([
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      Part.countDocuments(),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Order.aggregate([{ $match: paid }, { $group: { _id: null, total: { $sum: '$totalAmount' }, orders: { $sum: 1 } } }]),
      Order.aggregate([
        { $match: { ...paid, createdAt: { $gte: since30 } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, total: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: paid }, { $unwind: '$items' },
        { $group: { _id: '$items.part', name: { $first: '$items.name' }, sold: { $sum: '$items.quantity' } } },
        { $sort: { sold: -1 } }, { $limit: 5 },
      ]),
      User.countDocuments({ createdAt: { $gte: since7 } }),
      Payment.countDocuments({ status: 'success' }),
      // Platform revenue = the 5% commission on DELIVERED orders (parts only)
      Order.aggregate([{ $match: { status: 'delivered' } }, { $group: { _id: null, total: { $sum: '$commissionAmount' } } }]),
      // Delivery revenue = delivery fees collected on paid orders (100% platform / driver)
      Order.aggregate([{ $match: paid }, { $group: { _id: null, total: { $sum: '$deliveryFee' } } }]),
      // Pending payouts = what sellers asked for and has not been paid yet
      Withdrawal.aggregate([{ $match: { status: { $in: ['pending', 'approved'] } } }, { $group: { _id: null, total: { $sum: '$netPayout' }, count: { $sum: 1 } } }]),
    ]);

    const count = (rows, key) => (rows.find((r) => r._id === key) || { count: 0 }).count;
    res.json({
      success: true,
      users: { buyer: count(roles, 'buyer'), seller: count(roles, 'seller'), admin: count(roles, 'admin'), total: roles.reduce((n, r) => n + r.count, 0), newLast7Days: newUsers },
      parts,
      orders: Object.fromEntries(byStatus.map((r) => [r._id, r.count])),
      revenue: revenue[0] ? revenue[0].total : 0, // everything buyers paid (parts + delivery)
      platformRevenue: commission[0] ? commission[0].total : 0,
      deliveryRevenue: delivery[0] ? delivery[0].total : 0,
      pendingPayouts: payouts[0] ? payouts[0].total : 0,
      pendingPayoutCount: payouts[0] ? payouts[0].count : 0,
      paidOrders: revenue[0] ? revenue[0].orders : 0,
      successfulPayments: payments,
      byDay: fillDays(byDay, 30),
      topParts,
    });
  } catch (e) { next(e); }
};

// ---------- users ----------
exports.listUsers = async (req, res, next) => {
  try {
    const { limit, page, skip } = paging(req);
    const filter = {};
    const q = asString(req.query.q).trim().slice(0, 60);
    if (q) filter.$or = [{ name: new RegExp(escapeRegex(q), 'i') }, { email: new RegExp(escapeRegex(q), 'i') }];
    if (['buyer', 'seller', 'admin'].includes(req.query.role)) filter.role = req.query.role;
    const [items, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).select('name email role isActive createdAt shopName').lean(),
      User.countDocuments(filter),
    ]);
    res.json({ success: true, items, total, page, pages: Math.ceil(total / limit) });
  } catch (e) { next(e); }
};

exports.updateUser = async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return sendError(res, 400, 'SELF_CHANGE', 'You cannot change your own account.', 'Ntushobora guhindura konti yawe.');
    }
    const set = {};
    if (typeof req.body.isActive === 'boolean') set.isActive = req.body.isActive; // block / unblock
    if (['buyer', 'seller', 'admin'].includes(req.body.role)) set.role = req.body.role;
    if (!Object.keys(set).length) return sendError(res, 400, 'VALIDATION_ERROR', 'Nothing to change.', 'Nta cyo guhindura.');
    const user = await User.findByIdAndUpdate(req.params.id, { $set: set }, { new: true }).select('name email role isActive');
    if (!user) return notFound(res);
    res.json({ success: true, user });
  } catch (e) { next(e); }
};

// ---------- products ----------
exports.listProducts = async (req, res, next) => {
  try {
    const { limit, page, skip } = paging(req);
    const filter = {};
    const q = asString(req.query.q).trim().slice(0, 60);
    if (q) filter.$or = [{ 'name.en': new RegExp(escapeRegex(q), 'i') }, { 'name.rw': new RegExp(escapeRegex(q), 'i') }, { oemNumber: new RegExp(escapeRegex(q), 'i') }];
    const [items, total] = await Promise.all([
      Part.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('seller', 'name shopName').lean(),
      Part.countDocuments(filter),
    ]);
    res.json({ success: true, items, total, page, pages: Math.ceil(total / limit) });
  } catch (e) { next(e); }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const part = await Part.findById(req.params.id);
    if (!part) return notFound(res);
    await deletePart(part);
    res.json({ success: true });
  } catch (e) { next(e); }
};

// ---------- orders ----------
exports.listOrders = async (req, res, next) => {
  try {
    const { limit, page, skip } = paging(req);
    const filter = {};
    if (['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].includes(req.query.status)) filter.status = req.query.status;
    const [items, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('buyer', 'name').populate('seller', 'name shopName').lean(),
      Order.countDocuments(filter),
    ]);
    res.json({ success: true, items, total, page, pages: Math.ceil(total / limit) });
  } catch (e) { next(e); }
};

// ---------- categories ----------
const validName = (n) => n && typeof n.en === 'string' && typeof n.rw === 'string' && n.en.trim().length >= 2 && n.rw.trim().length >= 2 && n.en.length <= 60 && n.rw.length <= 60;
const cleanName = (n) => ({ en: n.en.trim().replace(/[<>]/g, ''), rw: n.rw.trim().replace(/[<>]/g, '') });

exports.listCategories = async (req, res, next) => {
  try {
    const [cats, usage] = await Promise.all([Category.find().sort({ key: 1 }).lean(), Part.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }])]);
    const used = Object.fromEntries(usage.map((u) => [u._id, u.count]));
    res.json({ success: true, items: cats.map((c) => ({ ...c, parts: used[c.key] || 0 })) });
  } catch (e) { next(e); }
};

exports.createCategory = async (req, res, next) => {
  try {
    const key = asString(req.body.key).trim();
    if (!/^[A-Za-z][A-Za-z0-9 ]{1,29}$/.test(key) || !validName(req.body.name)) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Key: letters/numbers (2-30). Names: 2-60 characters, both languages.', 'Urufunguzo: inyuguti/imibare (2-30). Amazina: inyuguti 2-60 mu ndimi zombi.');
    }
    if (await Category.exists({ key })) return sendError(res, 409, 'EXISTS', 'This category key already exists.', 'Uru rufunguzo rusanzwe.');
    const cat = await Category.create({ key, name: cleanName(req.body.name) });
    res.status(201).json({ success: true, category: cat });
  } catch (e) { next(e); }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const set = {};
    if (typeof req.body.isActive === 'boolean') set.isActive = req.body.isActive;
    if (req.body.name !== undefined) {
      if (!validName(req.body.name)) return sendError(res, 400, 'VALIDATION_ERROR', 'Names: 2-60 characters, both languages.', 'Amazina: inyuguti 2-60 mu ndimi zombi.');
      set.name = cleanName(req.body.name);
    }
    const cat = await Category.findOneAndUpdate({ key: asString(req.params.key) }, { $set: set }, { new: true });
    if (!cat) return notFound(res);
    res.json({ success: true, category: cat });
  } catch (e) { next(e); }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const key = asString(req.params.key);
    if (await Part.exists({ category: key })) {
      return sendError(res, 409, 'IN_USE', 'Parts use this category. Hide it instead of deleting it.', 'Hari ibice bikoresha iki cyiciro. Ubundi ubihishe aho kugisiba.');
    }
    await Category.deleteOne({ key });
    res.json({ success: true });
  } catch (e) { next(e); }
};

// ---------- seller withdrawals ----------
exports.listWithdrawals = async (req, res, next) => {
  try {
    const { limit, page, skip } = paging(req);
    const filter = ['pending', 'approved', 'paid', 'rejected'].includes(req.query.status) ? { status: req.query.status } : {};
    const [items, total] = await Promise.all([
      Withdrawal.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('seller', 'name shopName').select('-orders').lean(),
      Withdrawal.countDocuments(filter),
    ]);
    res.json({ success: true, items, total, page, pages: Math.ceil(total / limit), commissionRate: require('../services/pricing').commissionRate() });
  } catch (e) { next(e); }
};

// PATCH /api/admin/withdrawals/:id  { action: 'pay' | 'reject', reference?, reason? }
// "pay" records that the admin SENT the money by mobile money (the transfer itself is done by the admin).
exports.updateWithdrawal = async (req, res, next) => {
  try {
    const w = await Withdrawal.findById(req.params.id);
    if (!w) return notFound(res);
    const clean = (v, n) => asString(v).replace(/[<>]/g, '').trim().slice(0, n);
    const open = { _id: w._id, status: { $in: ['pending', 'approved'] } };
    const gone = (res2) => sendError(res2, 409, 'ALREADY_DONE', 'This request was already processed.', 'Iki cyifuzo cyamaze gukorwa.');
    const amount = w.netPayout.toLocaleString('en-US');

    if (req.body.action === 'pay') {
      const done = await Withdrawal.findOneAndUpdate(open, { $set: { status: 'paid', paidAt: new Date(), paidBy: req.user._id, reference: clean(req.body.reference, 60) } }, { new: true });
      if (!done) return gone(res);
      await Order.updateMany({ withdrawal: w._id }, { $set: { payoutStatus: 'paid' } });
      await notify(w.seller, 'withdrawal_paid', `${amount} RWF was sent to ${w.momoPhone.slice(0, 3)}****${w.momoPhone.slice(-3)}.`, `${amount} RWF yoherejwe kuri ${w.momoPhone.slice(0, 3)}****${w.momoPhone.slice(-3)}.`, '/seller');
      return res.json({ success: true, withdrawal: done });
    }
    if (req.body.action === 'reject') {
      const done = await Withdrawal.findOneAndUpdate(open, { $set: { status: 'rejected', rejectReason: clean(req.body.reason, 200) } }, { new: true });
      if (!done) return gone(res);
      await Order.updateMany({ withdrawal: w._id }, { $set: { payoutStatus: 'none' }, $unset: { withdrawal: '' } }); // money goes back to the seller's balance
      await notify(w.seller, 'withdrawal_rejected', `Your withdrawal of ${amount} RWF was not approved. The money is back in your balance.`, `Igikorwa cyawe cyo gukuramo ${amount} RWF nticyemewe. Amafaranga yagarutse kuri konti yawe.`, '/seller');
      return res.json({ success: true, withdrawal: done });
    }
    return sendError(res, 400, 'VALIDATION_ERROR', 'Unknown action.', 'Igikorwa kitazwi.');
  } catch (e) { next(e); }
};
