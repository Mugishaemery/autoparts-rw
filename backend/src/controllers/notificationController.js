// FR17: the buyer / seller reads their notifications.
const Notification = require('../models/Notification');

exports.list = async (req, res, next) => {
  try {
    const [items, unread] = await Promise.all([
      Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30).lean(),
      Notification.countDocuments({ user: req.user._id, read: false }),
    ]);
    res.json({ success: true, items, unread });
  } catch (e) { next(e); }
};

exports.readAll = async (req, res, next) => {
  try {
    await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } });
    res.json({ success: true });
  } catch (e) { next(e); }
};

exports.readOne = async (req, res, next) => {
  try {
    await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { $set: { read: true } });
    res.json({ success: true });
  } catch (e) { next(e); }
};
