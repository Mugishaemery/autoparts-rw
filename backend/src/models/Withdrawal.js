// A seller asks to be paid the money earned on DELIVERED orders. The admin sends it by mobile money and marks it paid.
const mongoose = require('mongoose');

const withdrawalSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    orders: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Order' }],
    grossSale: { type: Number, required: true }, // parts only
    commission: { type: Number, required: true }, // the platform's cut
    netPayout: { type: Number, required: true }, // amount to send to the seller (never includes delivery fees)
    momoPhone: { type: String, required: true }, // where the admin sends the money (seen by admin only)
    provider: { type: String, enum: ['mtn', 'airtel'], required: true },
    status: { type: String, enum: ['pending', 'approved', 'paid', 'rejected'], default: 'pending', index: true },
    reference: String, // mobile money transaction id typed by the admin
    rejectReason: String,
    paidAt: Date,
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Withdrawal', withdrawalSchema);
