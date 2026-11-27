// FR13: PartBot dialogue manager.  POST /api/chat
// The Python service only UNDERSTANDS the message (intent + entities).
// This file DOES the work with the database (find parts, check fit, add to cart, track order).
const Part = require('../models/Part');
const Vehicle = require('../models/Vehicle');
const Order = require('../models/Order');
const ai = require('../services/aiClient');
const M = require('../services/chatMessages');
const { partIdsForVehicle } = require('../services/compatibilityService');
const { addToCart } = require('../services/cartService');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rx = (s) => new RegExp(escapeRegex(s), 'i');

// What the chat window needs to draw a part card.
const toSuggestion = (p, fits) => ({
  partId: p._id, name: p.name, price: p.price, stock: p.stock, oemNumber: p.oemNumber, shop: p.shop, category: p.category, fits,
});

// Search parts by name terms (English + Kinyarwanda names). If a vehicle is known, return ONLY parts that fit it.
async function findParts({ terms = [], category, vehicleId, limit = 4 }) {
  const filter = {};
  if (terms.length) filter.$or = terms.flatMap((t) => [{ 'name.en': rx(t) }, { 'name.rw': rx(t) }]);
  else if (category) filter.category = category;

  if (vehicleId) filter._id = { $in: await partIdsForVehicle(vehicleId) };
  const parts = await Part.find(filter).sort({ stock: -1, price: 1 }).limit(limit).lean();
  return parts.map((p) => toSuggestion(p, vehicleId ? true : null));
}

// Turns "Toyota Corolla 2010" (from the AI) or the vehicle chosen on the website into a vehicleId.
async function resolveVehicle(entity, contextVehicleId) {
  if (entity && entity.model && entity.year) {
    const v = await Vehicle.findOne({ model: new RegExp(`^${escapeRegex(entity.model)}$`, 'i'), yearFrom: { $lte: entity.year }, yearTo: { $gte: entity.year } }).lean();
    return v ? { id: v._id, label: `${v.make} ${v.model} ${entity.year}` } : { notFound: true };
  }
  if (entity && entity.model) return { needYear: true, model: entity.model };
  if (contextVehicleId) {
    const v = await Vehicle.findById(contextVehicleId).lean();
    if (v) return { id: v._id, label: `${v.make} ${v.model}` };
  }
  return null;
}

const say = (reply, extra = {}) => ({ reply, suggestions: [], quickReplies: [], ...extra });

// ---------- actions ----------
async function doAddToCart(user, partId, quantity, lang) {
  if (!user) return say(M.needLogin(lang));
  const r = await addToCart(user._id, partId, quantity);
  if (r.error === 'NOT_FOUND') return say(M.notFound(lang));
  const name = r.part.name[lang];
  if (r.error === 'OUT_OF_STOCK') return say(M.outOfStock(lang, name));
  return say(M.added(lang, name, r.quantity, r.capped), { quickReplies: [{ type: 'link', ...M.links.cart }], lastPartId: r.part._id });
}

// ---------- intents ----------
const handlers = {
  greeting: (c) => say(M.greeting(c.lang)),
  thanks: (c) => say(M.thanks(c.lang)),
  help: (c) => say(M.help(c.lang)),
  fallback: (c) => say(M.fallback(c.lang)),

  // "my brakes squeak" -> explain + suggest parts
  async find_by_symptom(c) {
    const veh = await resolveVehicle(c.e.vehicle, c.vehicleId);
    const vid = veh && veh.id;
    const s = c.nlu.symptom;
    const suggestions = await findParts({ terms: s.terms, category: s.categories[0], vehicleId: vid, limit: 4 });
    if (!suggestions.length) return say(M.noParts(c.lang));
    return say(M.symptomIntro(c.lang, s.explain[c.lang], vid ? veh.label : null), { suggestions, lastPartId: suggestions[0].partId });
  },

  // "oil filter for Corolla 2010"
  async find_part(c) {
    const veh = await resolveVehicle(c.e.vehicle, c.vehicleId);
    const vid = veh && veh.id;
    const suggestions = await findParts({ terms: c.e.partTerms, category: c.e.category, vehicleId: vid, limit: 4 });
    if (!suggestions.length) return say(M.noParts(c.lang));
    return say(M.partsIntro(c.lang, vid ? veh.label : null), { suggestions, lastPartId: suggestions[0].partId });
  },

  // "does this brake pad fit my Honda Fit 2010?"  (FR5 inside the chat)
  async check_compat(c) {
    const veh = await resolveVehicle(c.e.vehicle, c.vehicleId);
    if (!veh) return say(M.needVehicle(c.lang));
    if (veh.needYear) return say(M.needYear(c.lang, veh.model));
    if (veh.notFound) return say(M.vehicleUnknown(c.lang));

    const fitIds = await partIdsForVehicle(veh.id);
    const fitSet = new Set(fitIds.map(String));

    // Which part(s)? Named in the message, or the one we talked about last.
    let parts = [];
    if (c.e.partTerms.length) {
      parts = await Part.find({ $or: c.e.partTerms.flatMap((t) => [{ 'name.en': rx(t) }, { 'name.rw': rx(t) }]) }).limit(4).lean();
    } else if (c.lastPartId) {
      parts = await Part.find({ _id: c.lastPartId }).lean();
    } else {
      // No part given: just show some parts that fit this vehicle
      const sample = await findParts({ vehicleId: veh.id, limit: 6 });
      return say(M.listFits(c.lang, veh.label), { suggestions: sample });
    }
    if (!parts.length) return say(M.noParts(c.lang));

    const suggestions = parts.map((p) => toSuggestion(p, fitSet.has(String(p._id))));

    // One part that does NOT fit: offer parts of the same category that do
    if (parts.length === 1 && !suggestions[0].fits) {
      const alt = await Part.find({ category: parts[0].category, _id: { $in: fitIds, $ne: parts[0]._id } }).limit(3).lean();
      const altSug = alt.map((p) => toSuggestion(p, true));
      return say(altSug.length ? `${M.fitCheck(c.lang, veh.label)} ${M.fitNoAlternatives(c.lang)}` : M.fitCheck(c.lang, veh.label),
        { suggestions: [...suggestions, ...altSug], lastPartId: parts[0]._id });
    }
    return say(M.fitCheck(c.lang, veh.label), { suggestions, lastPartId: parts[0]._id });
  },

  // "add oil filter to cart"  (FR13: add to cart from chat)
  async add_to_cart(c) {
    if (!c.user) return say(M.needLogin(c.lang));
    if (!c.e.partTerms.length && !c.e.category) {
      if (c.lastPartId) return doAddToCart(c.user, c.lastPartId, c.e.quantity, c.lang);
      return say(M.needPart(c.lang));
    }
    const veh = await resolveVehicle(c.e.vehicle, c.vehicleId);
    const found = await findParts({ terms: c.e.partTerms, category: c.e.category, vehicleId: veh && veh.id, limit: 4 });
    if (!found.length) return say(M.noParts(c.lang));
    if (found.length === 1) return doAddToCart(c.user, found[0].partId, c.e.quantity, c.lang);
    return say(M.whichOne(c.lang), { suggestions: found, lastPartId: found[0].partId });
  },

  // "track my order"
  async track_order(c) {
    if (!c.user) return say(M.needLogin(c.lang));
    const orders = await Order.find({ buyer: c.user._id }).sort({ createdAt: -1 }).limit(50).lean();
    if (!orders.length) return say(M.noOrders(c.lang));
    const order = c.e.orderRef ? orders.find((o) => String(o._id).endsWith(c.e.orderRef.toLowerCase())) : orders[0];
    if (!order) return say(M.orderNotFound(c.lang));
    const code = String(order._id).slice(-6).toUpperCase(); // short order number shown to the user
    return say(M.orderStatus(c.lang, code, order.status, order.totalAmount, order.paymentStatus),
      { quickReplies: [{ type: 'link', ...M.links.orders }] });
  },
};

exports.chat = async (req, res, next) => {
  try {
    const { message, action, vehicleId } = req.body;
    const uiLang = req.body.language || 'rw';
    const context = req.body.context || {};

    // Button press inside the chat ("Add to cart")
    if (action) {
      const out = await doAddToCart(req.user, action.partId, action.quantity || 1, uiLang);
      return res.json({ success: true, language: uiLang, intent: 'add_to_cart', ...out });
    }

    let nlu;
    try {
      nlu = await ai.understand(message, uiLang);
    } catch (e) {
      return res.json({ success: true, language: uiLang, intent: 'error', ...say(M.aiDown(uiLang)) });
    }

    const ctx = { nlu, e: nlu.entities, lang: nlu.language, user: req.user, vehicleId, lastPartId: context.lastPartId };
    const out = await (handlers[nlu.intent] || handlers.fallback)(ctx);
    res.json({ success: true, language: nlu.language, intent: nlu.intent, ...out });
  } catch (err) {
    next(err);
  }
};
