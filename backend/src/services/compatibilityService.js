// CORE of the project (FR5): all "does this part fit this vehicle?" logic lives here.
// The parts API, the product page and (Part 4) the chatbot all call these same functions.
const Compatibility = require('../models/Compatibility');

// IDs of ALL parts that fit a vehicle.
exports.partIdsForVehicle = (vehicleId) => Compatibility.find({ vehicle: vehicleId }).distinct('part');

// Does ONE part fit ONE vehicle? Returns true or false.
exports.checkFit = async (partId, vehicleId) => !!(await Compatibility.exists({ part: partId, vehicle: vehicleId }));

// All vehicles a part fits (for the "Compatible vehicles" list on the product page).
exports.vehiclesForPart = async (partId) => {
  const links = await Compatibility.find({ part: partId }).populate('vehicle').lean();
  return links.map((l) => l.vehicle).filter(Boolean);
};
