// Part: a spare part for sale. Names are stored in English AND Kinyarwanda.
const mongoose = require('mongoose');

// Categories are NOT hard-coded: the admin manages them in the Category collection (NFR6 scalability).
const SHOPS = ['Nyabugogo', 'Remera', 'Kicukiro'];

const partSchema = new mongoose.Schema(
  {
    name: { en: { type: String, required: true }, rw: { type: String, required: true } },
    description: { en: String, rw: String },
    category: { type: String, required: true, index: true }, // key of a Category
    oemNumber: { type: String, required: true, index: true },
    price: { type: Number, required: true, min: 0 }, // always RWF
    stock: { type: Number, required: true, min: 0, default: 0 },
    images: [String],
    shop: { type: String, enum: SHOPS, required: true, index: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);
partSchema.index({ 'name.en': 'text', 'name.rw': 'text', oemNumber: 'text' });

module.exports = mongoose.model('Part', partSchema);
module.exports.SHOPS = SHOPS;
