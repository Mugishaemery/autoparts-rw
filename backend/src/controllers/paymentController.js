// FR14: POST /api/payments/momo  (mobile money: MTN MoMo or Airtel Money, chosen with "provider")
const Payment = require('../models/Payment');
const payments = require('../services/paymentService');
const { sendError } = require('../utils/respond');

exports.pay = async (req, res, next) => {
  try {
    const r = await payments.initiate(req.user, req.body);
    switch (r.error) {
      case 'BAD_PHONE': return sendError(res, 400, r.error, 'Enter a valid number, for example 078XXXXXXX.', 'Andika nomero yemewe, urugero 078XXXXXXX.');
      case 'PREFIX_MISMATCH': return sendError(res, 400, r.error, 'This number does not match the chosen provider (MTN: 078/079, Airtel: 072/073).', 'Iyi nomero ntibihuye n\'uwo wahisemo (MTN: 078/079, Airtel: 072/073).');
      case 'ALREADY_PAID': return sendError(res, 409, r.error, 'This order is already paid.', 'Iyi komande yarishyuwe.');
      case 'NOT_FOUND': return sendError(res, 404, r.error, 'Nothing to pay for.', 'Nta cyo kwishyura.');
      case 'PROVIDER_ERROR': return sendError(res, 502, r.error, 'The mobile money service did not answer. Please try again.', 'Serivisi ya Mobile Money ntiyasubije. Ongera ugerageze.');
      default: return res.status(202).json({ success: true, existing: !!r.existing, payment: payments.toView(r.payment) });
    }
  } catch (e) { next(e); }
};

const findMine = async (req) => {
  const p = await Payment.findById(req.params.id);
  return p && (req.user.role === 'admin' || String(p.user) === String(req.user._id)) ? p : null;
};

// The frontend calls this every few seconds while the buyer approves on the phone.
exports.status = async (req, res, next) => {
  try {
    const p = await findMine(req);
    if (!p) return sendError(res, 404, 'NOT_FOUND', 'Payment not found.', 'Kwishyura ntibyabonetse.');
    res.json({ success: true, payment: payments.toView(await payments.refresh(p)) });
  } catch (e) { next(e); }
};

exports.receipt = async (req, res, next) => {
  try {
    const p = await findMine(req);
    if (!p || p.status !== 'success') return sendError(res, 404, 'NOT_FOUND', 'Receipt not found.', 'Inyemezabwishyu ntiyabonetse.');
    res.json({ success: true, receipt: await payments.buildReceipt(p) });
  } catch (e) { next(e); }
};
