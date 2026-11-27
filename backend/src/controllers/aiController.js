// FR4: POST /api/ai/identify  (multipart form: image=<file>, optional vehicleId)
const Part = require('../models/Part');
const ai = require('../services/aiClient');
const { partIdsForVehicle } = require('../services/compatibilityService');
const { sendError } = require('../utils/respond');

// Turns AI-service problems into friendly bilingual messages.
const aiProblem = (res, e) => {
  switch (e.code) {
    case 'BAD_IMAGE':
      return sendError(res, 400, 'BAD_IMAGE', 'This file is not a valid photo.', 'Iyi dosiye si ifoto yemewe.');
    case 'NO_INDEX':
    case 'INDEX_MISMATCH':
    case 'EMBEDDER_UNAVAILABLE':
    case 'NOT_READY':
      return sendError(res, 503, e.code, 'Photo search is not ready yet. Please search by name.', 'Gushakisha n\'ifoto ntibirahagera. Shakisha izina.');
    case 'AI_NOT_CONFIGURED':
    case 'AI_UNAVAILABLE':
      return sendError(res, 503, 'AI_UNAVAILABLE', 'Photo search is not available now. Please search by name.', 'Gushakisha n\'ifoto ntibishoboka ubu. Shakisha izina.');
    default:
      return sendError(res, 502, 'AI_ERROR', 'Photo search failed. Please try again.', 'Gushakisha n\'ifoto byanze. Ongera ugerageze.');
  }
};

exports.identify = async (req, res, next) => {
  try {
    if (!req.file) return sendError(res, 400, 'NO_FILE', 'Please choose a photo.', 'Hitamo ifoto.');

    let result;
    try {
      result = await ai.identifyImage(req.file.buffer, req.file.mimetype);
    } catch (e) {
      if (e instanceof ai.AiError) return aiProblem(res, e);
      throw e;
    }

    // The AI returns OEM numbers. We look up the real parts in OUR database (price, stock, seller).
    const oems = result.matches.map((m) => m.oem);
    const parts = await Part.find({ oemNumber: { $in: oems } }).sort({ price: 1 }).populate('seller', 'shopName').lean();

    // The same OEM may be sold by several shops: keep every offer, in-stock first, then cheapest.
    const offersByOem = {};
    for (const p of parts) (offersByOem[p.oemNumber] = offersByOem[p.oemNumber] || []).push(p);

    let fitSet = null;
    if (req.body.vehicleId) fitSet = new Set((await partIdsForVehicle(req.body.vehicleId)).map(String));

    const matches = result.matches.map((m) => {
      const offers = (offersByOem[m.oem] || []).sort((x, y) => (y.stock > 0) - (x.stock > 0) || x.price - y.price).slice(0, 5);
      offers.forEach((p) => { p.fits = fitSet ? fitSet.has(String(p._id)) : null; });
      return { ...m, part: offers[0] || null, offers }; // "part" = the best offer (kept for the Identify page)
    });

    res.json({ success: true, method: result.method, lowConfidence: result.lowConfidence, best: matches[0], matches });
  } catch (err) {
    next(err);
  }
};

// GET /api/ai/health : lets you check the private AI service through the backend (deployment test).
exports.health = async (req, res) => {
  try {
    res.json({ success: true, ai: await ai.health() });
  } catch (e) {
    sendError(res, 503, 'AI_UNAVAILABLE', 'AI service is not reachable.', 'AI service ntishoboye kuboneka.');
  }
};
