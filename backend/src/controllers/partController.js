const Part = require('../models/Part');
const { SHOPS } = require('../models/Part');
const Category = require('../models/Category');
const Compatibility = require('../models/Compatibility');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const { partIdsForVehicle, checkFit, vehiclesForPart } = require('../services/compatibilityService');
const { sendError } = require('../utils/respond');

// Escape special characters so a user cannot inject a regular expression.
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORTS = {
  newest: { createdAt: -1, _id: 1 },
  priceAsc: { price: 1, _id: 1 },
  priceDesc: { price: -1, _id: 1 },
  rating: { ratingAvg: -1, ratingCount: -1, _id: 1 },
};

// FR7 + FR5/FR6:  GET /api/parts?q=&category=&shop=&minPrice=&maxPrice=&inStock=&vehicleId=&onlyCompatible=&sort=&page=&limit=
exports.listParts = async (req, res, next) => {
  try {
    const { q, category, shop, make, minPrice, maxPrice, vehicleId, onlyCompatible, inStock, sort } = req.query;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 12;

    // Build the MongoDB filter step by step
    const filter = {};
    if (q && q.trim()) {
      const rx = new RegExp(escapeRegex(q.trim()), 'i'); // case-insensitive, matches English, Kinyarwanda, OEM
      filter.$or = [{ 'name.en': rx }, { 'name.rw': rx }, { oemNumber: rx }];
    }
    if (category) filter.category = category;
    if (shop) filter.shop = shop;
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (inStock === 'true') filter.stock = { $gt: 0 };

    // Brand filter (home page "Shop by car make"): parts that fit ANY vehicle of that make
    if (make) {
      const vids = await Vehicle.find({ make }).distinct('_id');
      filter._id = { $in: await Compatibility.find({ vehicle: { $in: vids } }).distinct('part') };
    }

    // Compatibility: a vehicle was chosen
    let fitSet = null;
    if (vehicleId) {
      const ids = await partIdsForVehicle(vehicleId);
      fitSet = new Set(ids.map(String));
      if (onlyCompatible !== 'false') {
        const have = filter._id && filter._id.$in ? new Set(filter._id.$in.map(String)) : null; // keep the brand filter too
        filter._id = { $in: have ? ids.filter((i) => have.has(String(i))) : ids }; // default = show ONLY parts that fit
      }
    }

    const [items, total] = await Promise.all([
      Part.find(filter)
        .sort(SORTS[sort] || SORTS.newest)
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('seller', 'name shopName')
        .lean(),
      Part.countDocuments(filter),
    ]);

    // Add fits: true / false (or null when no vehicle was chosen) to every part
    items.forEach((part) => { part.fits = fitSet ? fitSet.has(String(part._id)) : null; });

    res.json({ success: true, items, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
};

// Filter options for the UI: GET /api/parts/meta
exports.meta = async (req, res, next) => {
  try {
    const [range] = await Part.aggregate([{ $group: { _id: null, min: { $min: '$price' }, max: { $max: '$price' } } }]);
    const categories = await Category.find({ isActive: true }).sort({ key: 1 }).select('key name -_id').lean();
    res.json({ success: true, categories, shops: SHOPS, priceRange: range ? { min: range.min, max: range.max } : null });
  } catch (err) {
    next(err);
  }
};

// Home page numbers and "Shop by car make": GET /api/parts/summary (real numbers from the database)
exports.summary = async (req, res, next) => {
  try {
    const [parts, sellers, categories, makes] = await Promise.all([
      Part.countDocuments(),
      User.countDocuments({ role: 'seller', isActive: true }),
      Category.countDocuments({ isActive: true }),
      Compatibility.aggregate([
        { $lookup: { from: 'vehicles', localField: 'vehicle', foreignField: '_id', as: 'v' } },
        { $unwind: '$v' },
        { $group: { _id: '$v.make', parts: { $addToSet: '$part' }, models: { $addToSet: '$v.model' } } },
        { $project: { _id: 0, make: '$_id', parts: { $size: '$parts' }, models: 1 } },
        { $sort: { make: 1 } },
      ]),
    ]);
    res.json({ success: true, totals: { parts, makes: makes.length, sellers, categories }, makes });
  } catch (err) {
    next(err);
  }
};

// FR8: GET /api/parts/:id  (add ?vehicleId= to also get fits true/false)
exports.getPart = async (req, res, next) => {
  try {
    const part = await Part.findById(req.params.id).populate('seller', 'name shopName').lean();
    if (!part) return sendError(res, 404, 'NOT_FOUND', 'Part not found.', 'Igice nticyabonetse.');

    part.compatibleVehicles = await vehiclesForPart(part._id);
    part.fits = req.query.vehicleId ? await checkFit(part._id, req.query.vehicleId) : null;
    res.json({ success: true, part });
  } catch (err) {
    next(err);
  }
};

// Quick yes/no check: GET /api/parts/:id/fit?vehicleId=...   (also used by the chatbot in Part 4)
exports.fit = async (req, res, next) => {
  try {
    const [part, vehicle] = await Promise.all([
      Part.findById(req.params.id).select('name oemNumber').lean(),
      Vehicle.findById(req.query.vehicleId).lean(),
    ]);
    if (!part || !vehicle) return sendError(res, 404, 'NOT_FOUND', 'Part or vehicle not found.', 'Igice cyangwa imodoka ntibyabonetse.');
    res.json({ success: true, fits: await checkFit(part._id, vehicle._id), part, vehicle });
  } catch (err) {
    next(err);
  }
};
