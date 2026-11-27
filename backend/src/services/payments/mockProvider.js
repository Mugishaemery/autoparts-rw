// MOCK mobile money = a simulator for demos and tests (MOBILE_MONEY_MODE=mock, the default).
// It behaves like the sandbox:  the request stays PENDING for a few seconds, then
//   - a number ending in 00  -> FAILED (insufficient funds)
//   - any other number       -> SUCCESSFUL
// Nothing leaves our server. Use MOBILE_MONEY_MODE=sandbox for the real MTN / Airtel sandboxes.
const DELAY_MS = () => Number(process.env.MOCK_PAY_DELAY_MS || 4000);

exports.requestToPay = async () => ({ accepted: true });

exports.getStatus = async ({ phoneMasked, createdAt, amount, reference }) => {
  if (Date.now() - new Date(createdAt).getTime() < DELAY_MS()) return { status: 'PENDING' };
  if (phoneMasked.endsWith('00')) return { status: 'FAILED', reason: 'INSUFFICIENT_FUNDS' };
  return { status: 'SUCCESSFUL', amount, txnId: `MOCK-${reference.slice(0, 8)}` };
};
