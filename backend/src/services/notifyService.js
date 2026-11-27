// FR17: saves a notification in BOTH languages. A notification problem must never break an order or a payment.
const Notification = require('../models/Notification');

exports.notify = async (userId, type, en, rw, link) => {
  try {
    await Notification.create({ user: userId, type, message: { en, rw }, link });
  } catch (e) {
    console.error('Notification failed:', e.message);
  }
};
