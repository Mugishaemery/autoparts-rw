// FR6: Make > Model > Year dropdowns. Three small endpoints, one per dropdown.
const Vehicle = require('../models/Vehicle');

// GET /api/vehicles/all  ->  every vehicle generation (used by the seller form)
exports.all = async (req, res, next) => {
  try {
    const vehicles = await Vehicle.find().sort({ make: 1, model: 1, yearFrom: 1 }).lean();
    res.json({ success: true, vehicles });
  } catch (err) { next(err); }
};

// GET /api/vehicles/makes  ->  ["Bajaj", "Honda", ...]
exports.makes = async (req, res, next) => {
  try {
    const makes = await Vehicle.distinct('make');
    res.json({ success: true, makes: makes.sort() });
  } catch (err) { next(err); }
};

// GET /api/vehicles/models?make=Toyota  ->  ["Corolla", "Vitz"]
exports.models = async (req, res, next) => {
  try {
    const models = await Vehicle.distinct('model', { make: req.query.make });
    res.json({ success: true, models: models.sort() });
  } catch (err) { next(err); }
};

// GET /api/vehicles/years?make=Toyota&model=Corolla  ->  [{ year: 2019, vehicleId }, ...]
// Each year points to the vehicle (generation) that covers it. This is how Year selects the exact vehicle.
exports.years = async (req, res, next) => {
  try {
    const list = await Vehicle.find({ make: req.query.make, model: req.query.model }).lean();
    const seen = new Set();
    const years = [];
    for (const v of list) {
      for (let y = v.yearTo; y >= v.yearFrom; y--) {
        if (!seen.has(y)) { seen.add(y); years.push({ year: y, vehicleId: v._id }); }
      }
    }
    years.sort((a, b) => b.year - a.year);
    res.json({ success: true, years });
  } catch (err) { next(err); }
};
