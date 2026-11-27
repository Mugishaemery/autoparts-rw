// Cart and Wishlist: one document per user (FR9).
const mongoose = require('mongoose');

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: [
      {
        part: { type: mongoose.Schema.Types.ObjectId, ref: 'Part', required: true },
        quantity: { type: Number, min: 1, default: 1 },
      },
    ],
  },
  { timestamps: true }
);

const wishlistSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    parts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Part' }],
  },
  { timestamps: true }
);

module.exports = {
  Cart: mongoose.model('Cart', cartSchema),
  Wishlist: mongoose.model('Wishlist', wishlistSchema),
};
