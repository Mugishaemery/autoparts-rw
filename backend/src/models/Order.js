// Order = the parts bought from ONE seller. A checkout with parts from 3 shops creates 3 orders
// (one per shop) that share the same checkoutId and are paid together with ONE mobile money payment.
// Status flow (FR10): pending -> confirmed (after payment) -> shipped -> delivered.
const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    checkoutId: { type: String, required: true, index: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: [
      {
        part: { type: mongoose.Schema.Types.ObjectId, ref: 'Part', required: true },
        name: { en: String, rw: String }, // copied at purchase time, so old orders never change
        price: Number, // RWF per item at purchase time
        quantity: { type: Number, min: 1, required: true },
      },
    ],
    district: { type: String, required: true }, // where it is delivered: decides the delivery fee
    subtotal: { type: Number, required: true }, // parts only (RWF)
    deliveryFee: { type: Number, default: 0 }, // 100% for the platform / driver, no commission on it
    totalAmount: { type: Number, required: true }, // subtotal + deliveryFee: what the buyer pays. Calculated by the BACKEND only
    commissionRate: { type: Number, default: 0.05 },
    commissionAmount: { type: Number, default: 0 }, // rate x subtotal (never on the delivery fee)
    sellerNet: { type: Number, default: 0 }, // subtotal - commission = what the seller earns
    deliveredAt: Date, // when the money is RELEASED to the seller's balance
    payoutStatus: { type: String, enum: ['none', 'requested', 'paid'], default: 'none' },
    withdrawal: { type: mongoose.Schema.Types.ObjectId, ref: 'Withdrawal' },
    status: { type: String, enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'], default: 'pending' },
    paymentStatus: { type: String, enum: ['unpaid', 'paid', 'failed'], default: 'unpaid' },
    statusHistory: [{ status: String, at: { type: Date, default: Date.now }, _id: false }],
    deliveryAddress: { type: String, required: true },
    phone: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
