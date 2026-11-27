// Compatibility = the MANY-TO-MANY link between Part and Vehicle (core of FR5).
// One part fits many vehicles, and one vehicle accepts many parts.
const mongoose = require('mongoose');

const compatibilitySchema = new mongoose.Schema({
  part: { type: mongoose.Schema.Types.ObjectId, ref: 'Part', required: true },
  vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
});
compatibilitySchema.index({ part: 1, vehicle: 1 }, { unique: true }); // no duplicates
compatibilitySchema.index({ vehicle: 1 }); // fast "show parts for this vehicle"

module.exports = mongoose.model('Compatibility', compatibilitySchema);
