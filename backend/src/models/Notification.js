// Notification: order confirmed, payment success, order shipped, order delivered (FR17). Stored in both languages.
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['order_confirmed', 'payment_success', 'order_shipped', 'order_delivered', 'withdrawal_requested', 'withdrawal_paid', 'withdrawal_rejected'], required: true },
    message: { en: String, rw: String },
    link: String,
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);
