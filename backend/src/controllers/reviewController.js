// FR16: a buyer can rate a part AFTER buying and paying for it.
const Review = require('../models/Review');
const Order = require('../models/Order');
const Part = require('../models/Part');
const { sendError } = require('../utils/respond');

// The paid order that proves the purchase
const purchaseOrder = (buyer, partId) =>
  Order.findOne({ buyer, 'items.part': partId, paymentStatus: 'paid', status: { $ne: 'cancelled' } }).select('_id');

// Recalculate the average rating stored on the part
async function updateRating(partId) {
  const [s] = await Review.aggregate([{ $match: { part: partId } }, { $group: { _id: '$part', avg: { $avg: '$rating' }, count: { $sum: 1 } } }]);
  await Part.updateOne({ _id: partId }, { $set: { ratingAvg: s ? Math.round(s.avg * 10) / 10 : 0, ratingCount: s ? s.count : 0 } });
}

exports.create = async (req, res, next) => {
  try {
    const { partId, rating, comment } = req.body;
    const order = await purchaseOrder(req.user._id, partId);
    if (!order) return sendError(res, 403, 'NOT_PURCHASED', 'Only buyers who paid for this part can review it.', 'Abaguze iki gice kandi bakishyura ni bo gusa bashobora gutanga igitekerezo.');

    // One review per buyer per part: sending again updates it.
    const review = await Review.findOneAndUpdate(
      { part: partId, buyer: req.user._id },
      { $set: { rating, comment: comment || '', order: order._id } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    await updateRating(review.part);
    res.status(201).json({ success: true, review });
  } catch (e) { next(e); }
};

exports.listForPart = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 10;
    const page = parseInt(req.query.page, 10) || 1;
    const filter = { part: req.params.partId };
    const [rows, total, part] = await Promise.all([
      Review.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('buyer', 'name').lean(),
      Review.countDocuments(filter),
      Part.findById(req.params.partId).select('ratingAvg ratingCount').lean(),
    ]);
    // Show only the first name (privacy)
    const items = rows.map((r) => ({ _id: r._id, rating: r.rating, comment: r.comment, createdAt: r.createdAt, name: ((r.buyer && r.buyer.name) || '').split(' ')[0] }));
    res.json({ success: true, items, total, page, pages: Math.ceil(total / limit), ratingAvg: part ? part.ratingAvg : 0, ratingCount: part ? part.ratingCount : 0 });
  } catch (e) { next(e); }
};

// Tells the product page whether to show the review form
exports.canReview = async (req, res, next) => {
  try {
    const [order, mine] = await Promise.all([purchaseOrder(req.user._id, req.params.partId), Review.findOne({ part: req.params.partId, buyer: req.user._id }).lean()]);
    res.json({ success: true, canReview: !!order, myReview: mine ? { rating: mine.rating, comment: mine.comment } : null });
  } catch (e) { next(e); }
};
