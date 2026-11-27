// Vehicle: Make > Model > Year range. Used by the Compatibility Checker (FR6).
const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
  make: { type: String, required: true }, // Toyota, Honda, Nissan, Suzuki, Bajaj, TVS
  model: { type: String, required: true }, // Corolla, Vitz, Fit, Note, Swift, Boxer, ACE
  yearFrom: { type: Number, required: true },
  yearTo: { type: Number, required: true },
  type: { type: String, enum: ['car', 'motorcycle'], default: 'car' },
});
vehicleSchema.index({ make: 1, model: 1, yearFrom: 1 });

module.exports = mongoose.model('Vehicle', vehicleSchema);
