// Review: a buyer rates a part AFTER buying it (FR16). One review per buyer per part.
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    part: { type: mongoose.Schema.Types.ObjectId, ref: 'Part', required: true, index: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, maxlength: 500 },
  },
  { timestamps: true }
);
reviewSchema.index({ part: 1, buyer: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
