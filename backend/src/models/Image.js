// Part photos are stored IN MONGODB (not on the server disk), because Railway containers lose their files on every redeploy.
// The file gets a new random id, so the original file name is never used (NFR2: rename files).
const mongoose = require('mongoose');

const imageSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, enum: ['image/jpeg', 'image/png', 'image/webp'], required: true },
    size: Number,
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Image', imageSchema);
