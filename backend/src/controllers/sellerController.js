// FR11: Seller dashboard API. Every query is limited to the logged-in seller's OWN parts and orders.
const mongoose = require('mongoose');
const Part = require('../models/Part');
const { SHOPS } = require('../models/Part');
const Category = require('../models/Category');
const Vehicle = require('../models/Vehicle');
const Order = require('../models/Order');
const Compatibility = require('../models/Compatibility');
const Image = require('../models/Image');
const Withdrawal = require('../models/Withdrawal');
const User = require('../models/User');
const { notify } = require('../services/notifyService');
const { normalizePhone } = require('../utils/rwPhone');
const { commissionRate, minWithdrawal } = require('../services/pricing');
const { cleanPartInput } = require('../services/partPayload');
const { deletePart } = require('../services/partService');
const { fillDays } = require('../services/statsUtil');
const { sendError } = require('../utils/respond');

const isId = (v) => typeof v === 'string' && /^[a-f0-9]{24}$/.test(v);
const notFound = (res) => sendError(res, 404, 'NOT_FOUND', 'Part not found.', 'Igice nticyabonetse.');

// Same checks for create and update. Returns the clean data, or sends an error and returns null.
async function readForm(req, res) {
  const { errors, data } = cleanPartInput(req.body, SHOPS);
  if (errors.length) {
    res.status(400).json({ success: false, code: 'VALIDATION_ERROR', fields: errors,
      message: { en: 'Please check the form.', rw: 'Reba ibyo wujuje.' } });
    return null;
  }
  if (!(await Category.exists({ key: data.category, isActive: true }))) {
    res.status(400).json({ success: false, code: 'VALIDATION_ERROR', fields: ['category'], message: { en: 'Unknown category.', rw: 'Icyiciro kitazwi.' } });
    return null;
  }
  if ((await Vehicle.countDocuments({ _id: { $in: data.vehicleIds } })) !== data.vehicleIds.length) {
    res.status(400).json({ success: false, code: 'VALIDATION_ERROR', fields: ['vehicleIds'], message: { en: 'Unknown vehicle.', rw: 'Imodoka itazwi.' } });
    return null;
  }
  return data;
}

const setLinks = async (partId, vehicleIds) => {
  await Compatibility.deleteMany({ part: partId });
  await Compatibility.insertMany(vehicleIds.map((v) => ({ part: partId, vehicle: v })));
};

exports.listParts = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 10;
    const page = parseInt(req.query.page, 10) || 1;
    const filter = { seller: req.user._id };
    const [items, total] = await Promise.all([
      Part.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Part.countDocuments(filter),
    ]);
    res.json({ success: true, items, total, page, pages: Math.ceil(total / limit) });
  } catch (e) { next(e); }
};

exports.getPart = async (req, res, next) => {
  try {
    const part = await Part.findOne({ _id: req.params.id, seller: req.user._id }).lean();
    if (!part) return notFound(res);
    const links = await Compatibility.find({ part: part._id }).select('vehicle').lean();
    res.json({ success: true, part: { ...part, vehicleIds: links.map((l) => String(l.vehicle)) } });
  } catch (e) { next(e); }
};

exports.createPart = async (req, res, next) => {
  try {
    const data = await readForm(req, res);
    if (!data) return;
    const { vehicleIds, ...fields } = data;
    const part = await Part.create({ ...fields, seller: req.user._id });
    await setLinks(part._id, vehicleIds);
    res.status(201).json({ success: true, part });
  } catch (e) { next(e); }
};

exports.updatePart = async (req, res, next) => {
  try {
    const part = await Part.findOne({ _id: req.params.id, seller: req.user._id });
    if (!part) return notFound(res);
    const data = await readForm(req, res);
    if (!data) return;
    const { vehicleIds, ...fields } = data;

    const removed = (part.images || []).filter((id) => !fields.images.includes(String(id)));
    Object.assign(part, fields);
    await part.save();
    await setLinks(part._id, vehicleIds);
    if (removed.length) await Image.deleteMany({ _id: { $in: removed }, owner: req.user._id }); // photos no longer used
    res.json({ success: true, part });
  } catch (e) { next(e); }
};

exports.setStock = async (req, res, next) => {
  try {
    const stock = req.body.stock;
    if (!Number.isInteger(stock) || stock < 0 || stock > 100000) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Stock must be a whole number from 0 to 100000.', 'Ibihari bigomba kuba umubare wuzuye kuva kuri 0 kugeza 100000.');
    }
    const part = await Part.findOneAndUpdate({ _id: req.params.id, seller: req.user._id }, { $set: { stock } }, { new: true });
    if (!part) return notFound(res);
    res.json({ success: true, part });
  } catch (e) { next(e); }
};

exports.removePart = async (req, res, next) => {
  try {
    const part = await Part.findOne({ _id: req.params.id, seller: req.user._id });
    if (!part) return notFound(res);
    await deletePart(part);
    res.json({ success: true });
  } catch (e) { next(e); }
};

// "View sales": totals, last 30 days, parts to restock
exports.stats = async (req, res, next) => {
  try {
    const sellerId = req.user._id;
    const paid = { seller: sellerId, paymentStatus: 'paid', status: { $ne: 'cancelled' } };
    const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);

    const [tot, units, byDay, toShip, lowStock, partsCount] = await Promise.all([
      Order.aggregate([{ $match: paid }, { $group: { _id: null, revenue: { $sum: { $ifNull: ['$subtotal', '$totalAmount'] } }, orders: { $sum: 1 } } }]), // parts only: delivery fees are not the seller's money
      Order.aggregate([{ $match: paid }, { $unwind: '$items' }, { $group: { _id: null, units: { $sum: '$items.quantity' } } }]),
      Order.aggregate([
        { $match: { ...paid, createdAt: { $gte: since } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, total: { $sum: { $ifNull: ['$subtotal', '$totalAmount'] } }, orders: { $sum: 1 } } },
      ]),
      Order.countDocuments({ seller: sellerId, status: 'confirmed' }),
      Part.find({ seller: sellerId, stock: { $lte: 5 } }).select('name stock').sort({ stock: 1 }).limit(10).lean(),
      Part.countDocuments({ seller: sellerId }),
    ]);

    res.json({
      success: true,
      revenue: tot[0] ? tot[0].revenue : 0,
      orders: tot[0] ? tot[0].orders : 0,
      units: units[0] ? units[0].units : 0,
      toShip, partsCount, lowStock,
      byDay: fillDays(byDay, 30),
    });
  } catch (e) { next(e); }
};

// ---------------- Earnings and withdrawals ----------------
// The seller's balance is CALCULATED from delivered orders (sellerNet = parts price minus the platform commission):
//   available   = delivered orders not yet requested        openWithdrawals = requested, waiting for the admin
//   earnedNet   = all delivered orders                      paidOut         = withdrawals the admin has paid
const sumNet = (match) => Order.aggregate([{ $match: match }, { $group: { _id: null, net: { $sum: '$sellerNet' }, count: { $sum: 1 } } }]);

async function balances(sellerId) {
  const [earned, avail, waiting, wd] = await Promise.all([
    sumNet({ seller: sellerId, status: 'delivered' }),
    sumNet({ seller: sellerId, status: 'delivered', payoutStatus: 'none' }),
    sumNet({ seller: sellerId, paymentStatus: 'paid', status: { $in: ['confirmed', 'shipped'] } }), // paid, not delivered yet
    Withdrawal.aggregate([{ $match: { seller: sellerId } }, { $group: { _id: '$status', total: { $sum: '$netPayout' } } }]),
  ]);
  const w = (s) => (wd.find((x) => x._id === s) || { total: 0 }).total;
  const available = avail[0] ? avail[0].net : 0;
  const min = minWithdrawal();
  return {
    commissionRate: commissionRate(), minWithdrawal: min,
    available, earnedNet: earned[0] ? earned[0].net : 0, pendingRelease: waiting[0] ? waiting[0].net : 0,
    openWithdrawals: w('pending') + w('approved'), paidOut: w('paid'),
    withdrawable: available >= min ? available : 0, // can be requested right now
  };
}

exports.earnings = async (req, res, next) => {
  try { res.json({ success: true, ...(await balances(req.user._id)) }); } catch (e) { next(e); }
};

exports.listWithdrawals = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 10;
    const page = parseInt(req.query.page, 10) || 1;
    const [items, total] = await Promise.all([
      Withdrawal.find({ seller: req.user._id }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select('-orders -paidBy').lean(),
      Withdrawal.countDocuments({ seller: req.user._id }),
    ]);
    res.json({ success: true, items, total, page, pages: Math.ceil(total / limit) });
  } catch (e) { next(e); }
};

// POST /api/seller/withdrawals { phone }: asks to be paid everything that is available
exports.requestWithdrawal = async (req, res, next) => {
  try {
    const phone = normalizePhone(req.body.phone);
    if (!phone) return sendError(res, 400, 'BAD_PHONE', 'Enter a valid mobile money number, for example 078XXXXXXX.', 'Andika nomero ya Mobile Money yemewe, urugero 078XXXXXXX.');
    const min = minWithdrawal();
    const b = await balances(req.user._id);
    if (b.available < min) {
      return sendError(res, 400, 'BELOW_MINIMUM', `Available after buyer confirms delivery. Minimum withdrawal: ${min.toLocaleString('en-US')} RWF.`, `Bishoboka nyuma y'uko umuguzi yemeje ko yakiriye. Gukuramo ntibiri munsi ya ${min.toLocaleString('en-US')} RWF.`);
    }

    // Claim the delivered orders with ONE conditional update, so two clicks cannot pay the same orders twice.
    const wid = new mongoose.Types.ObjectId();
    const claim = await Order.updateMany({ seller: req.user._id, status: 'delivered', payoutStatus: 'none' }, { $set: { payoutStatus: 'requested', withdrawal: wid } });
    const claimed = claim.modifiedCount ? await Order.find({ withdrawal: wid }).select('subtotal commissionAmount sellerNet').lean() : [];
    const net = claimed.reduce((n, o) => n + (o.sellerNet || 0), 0);
    if (!claimed.length || net < min) {
      if (claimed.length) await Order.updateMany({ withdrawal: wid }, { $set: { payoutStatus: 'none' }, $unset: { withdrawal: '' } });
      return sendError(res, 409, 'NOTHING_TO_WITHDRAW', 'Nothing available to withdraw right now.', 'Nta cyo gukuramo ubu.');
    }

    const w = await Withdrawal.create({
      _id: wid, seller: req.user._id, orders: claimed.map((o) => o._id),
      grossSale: claimed.reduce((n, o) => n + (o.subtotal || 0), 0), commission: claimed.reduce((n, o) => n + (o.commissionAmount || 0), 0),
      netPayout: net, momoPhone: phone.local, provider: phone.provider,
    });
    for (const admin of await User.find({ role: 'admin', isActive: true }).select('_id').lean()) {
      await notify(admin._id, 'withdrawal_requested', `${req.user.name} asked to withdraw ${net.toLocaleString('en-US')} RWF.`, `${req.user.name} arasaba gukuramo ${net.toLocaleString('en-US')} RWF.`, '/admin/withdrawals');
    }
    res.status(201).json({ success: true, withdrawal: w });
  } catch (e) { next(e); }
};
