// Small PURE functions (no database) so they are easy to test and to explain.

// Who may move an order forward? ("pending -> confirmed" is only done by the system when a payment succeeds.)
//   seller: confirmed -> shipped (handed to delivery)      admin: confirmed -> shipped -> delivered
//   buyer:  shipped -> delivered ("I received it")
// "delivered" RELEASES the seller's money, so the seller can never mark it themselves.
const FLOW = {
  seller: { confirmed: ['shipped'] },
  admin: { confirmed: ['shipped'], shipped: ['delivered'] },
  buyer: { shipped: ['delivered'] },
};
exports.canMove = (role, from, to) => ((FLOW[role] || {})[from] || []).includes(to);

// Groups cart lines by seller: { sellerId: [line, line] }  -> one order per seller.
exports.groupBySeller = (lines) =>
  lines.reduce((acc, line) => {
    const key = String(line.part.seller);
    (acc[key] = acc[key] || []).push(line);
    return acc;
  }, {});

// Money check: the amount the provider says it received must equal the amount we asked for.
// Some providers do not return an amount in the status call (undefined): then nothing to compare.
exports.amountMatches = (expected, reported) =>
  reported === undefined || reported === null || Number(reported) === Number(expected);

exports.orderCode = (id) => String(id).slice(-6).toUpperCase();

exports.receiptNo = (date, paymentId) => {
  const d = new Date(date).toISOString().slice(0, 10).replace(/-/g, '');
  return `RCP-${d}-${String(paymentId).slice(-6).toUpperCase()}`;
};
