// Payment = ONE mobile money payment for ONE checkout (it can cover several orders).
// We NEVER ask for or store the MoMo PIN: the customer types it on the phone prompt from MTN / Airtel (NFR2).
// We also keep only a MASKED phone number (078****123).
const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    checkoutId: { type: String, required: true, index: true },
    orders: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Order' }],
    provider: { type: String, enum: ['mtn', 'airtel'], required: true },
    phoneMasked: { type: String, required: true },
    amount: { type: Number, required: true }, // RWF, calculated by the backend from the orders
    currency: { type: String, default: 'RWF' },
    status: { type: String, enum: ['pending', 'success', 'failed'], default: 'pending' },
    failureReason: String, // INSUFFICIENT_FUNDS, REJECTED, EXPIRED, AMOUNT_MISMATCH ...
    providerRef: { type: String, required: true, unique: true }, // our unique id sent to MTN / Airtel
    providerTxnId: String, // id given by MTN / Airtel when the payment succeeds
    receiptNo: String, // e.g. RCP-20261125-3F9A2C
    paidAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
