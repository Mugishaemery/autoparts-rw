// FR9: Cart + Wishlist. All routes need a logged-in Buyer.
const Part = require('../models/Part');
const { Wishlist } = require('../models/Cart');
const cart = require('../services/cartService');
const { sendError } = require('../utils/respond');

const NOT_FOUND = (res) => sendError(res, 404, 'NOT_FOUND', 'Part not found.', 'Igice nticyabonetse.');

exports.getCart = async (req, res, next) => {
  try { res.json({ success: true, ...(await cart.getCartView(req.user._id)) }); } catch (e) { next(e); }
};

exports.addItem = async (req, res, next) => {
  try {
    const r = await cart.addToCart(req.user._id, req.body.partId, req.body.quantity || 1);
    if (r.error === 'NOT_FOUND') return NOT_FOUND(res);
    if (r.error === 'OUT_OF_STOCK') return sendError(res, 409, 'OUT_OF_STOCK', 'This part is out of stock.', 'Iki gice nta bihari.');
    res.status(201).json({ success: true, quantity: r.quantity, capped: r.capped, ...(await cart.getCartView(req.user._id)) });
  } catch (e) { next(e); }
};

exports.setItem = async (req, res, next) => {
  try {
    const r = await cart.setQuantity(req.user._id, req.params.partId, req.body.quantity);
    if (r.error) return NOT_FOUND(res);
    res.json({ success: true, capped: r.capped, ...(await cart.getCartView(req.user._id)) });
  } catch (e) { next(e); }
};

exports.removeItem = async (req, res, next) => {
  try {
    await cart.removeItem(req.user._id, req.params.partId);
    res.json({ success: true, ...(await cart.getCartView(req.user._id)) });
  } catch (e) { next(e); }
};

// ---- Wishlist ----
exports.getWishlist = async (req, res, next) => {
  try {
    const w = await Wishlist.findOne({ user: req.user._id }).populate('parts', 'name price stock images category oemNumber shop').lean();
    res.json({ success: true, parts: ((w && w.parts) || []).filter(Boolean) });
  } catch (e) { next(e); }
};

exports.addWish = async (req, res, next) => {
  try {
    if (!(await Part.exists({ _id: req.params.partId }))) return NOT_FOUND(res);
    await Wishlist.updateOne({ user: req.user._id }, { $addToSet: { parts: req.params.partId } }, { upsert: true });
    res.status(201).json({ success: true });
  } catch (e) { next(e); }
};

exports.removeWish = async (req, res, next) => {
  try {
    await Wishlist.updateOne({ user: req.user._id }, { $pull: { parts: req.params.partId } });
    res.json({ success: true });
  } catch (e) { next(e); }
};

// Which of these parts did I save? Used by the heart button on the product page.
exports.hasWish = async (req, res, next) => {
  try {
    const w = await Wishlist.exists({ user: req.user._id, parts: req.params.partId });
    res.json({ success: true, saved: !!w });
  } catch (e) { next(e); }
};
