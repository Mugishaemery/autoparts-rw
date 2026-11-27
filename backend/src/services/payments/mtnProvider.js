// MTN MoMo "Collection / Request to Pay" (sandbox: https://momodeveloper.mtn.com).
// The customer gets a prompt on their phone and enters the PIN THERE. We never see the PIN.
// NOTE: written from MTN's public documentation. Check the current docs when you connect your sandbox keys.
// The sandbox only accepts currency EUR (set MOMO_CURRENCY=EUR). In production it is RWF.
let cached = null;
const base = () => process.env.MOMO_BASE_URL || 'https://sandbox.momodeveloper.mtn.com';
const common = () => ({ 'Ocp-Apim-Subscription-Key': process.env.MOMO_SUBSCRIPTION_KEY });

async function getToken() {
  if (cached && cached.expires > Date.now() + 30000) return cached.value;
  const basic = Buffer.from(`${process.env.MOMO_USER_ID}:${process.env.MOMO_API_KEY}`).toString('base64');
  const res = await fetch(`${base()}/collection/token/`, {
    method: 'POST', headers: { Authorization: `Basic ${basic}`, ...common() }, signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`MTN token failed (${res.status})`);
  const d = await res.json();
  cached = { value: d.access_token, expires: Date.now() + d.expires_in * 1000 };
  return cached.value;
}

exports.requestToPay = async ({ reference, msisdn, amount, message }) => {
  const res = await fetch(`${base()}/collection/v1_0/requesttopay`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await getToken()}`,
      'X-Reference-Id': reference,
      'X-Target-Environment': process.env.MOMO_TARGET_ENV || 'sandbox',
      'Content-Type': 'application/json',
      ...common(),
    },
    body: JSON.stringify({
      amount: String(amount),
      currency: process.env.MOMO_CURRENCY || 'EUR',
      externalId: reference.slice(0, 12),
      payer: { partyIdType: 'MSISDN', partyId: msisdn },
      payerMessage: message,
      payeeNote: message,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (res.status !== 202) throw new Error(`MTN requestToPay failed (${res.status})`); // 202 = accepted
  return { accepted: true };
};

exports.getStatus = async ({ reference }) => {
  const res = await fetch(`${base()}/collection/v1_0/requesttopay/${reference}`, {
    headers: {
      Authorization: `Bearer ${await getToken()}`,
      'X-Target-Environment': process.env.MOMO_TARGET_ENV || 'sandbox',
      ...common(),
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`MTN status failed (${res.status})`);
  const d = await res.json(); // { status: 'PENDING' | 'SUCCESSFUL' | 'FAILED', amount, financialTransactionId, reason }
  const reason = typeof d.reason === 'object' && d.reason ? d.reason.code : d.reason;
  return { status: d.status, amount: d.amount !== undefined ? Number(d.amount) : undefined, txnId: d.financialTransactionId, reason };
};
