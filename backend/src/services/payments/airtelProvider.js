// Airtel Money Open API "Collection" (staging: https://openapiuat.airtel.africa).
// NOTE: written from Airtel's public documentation. Check the current docs when you connect your sandbox keys.
// Status codes: TS = success, TF = failed, TIP/TA = still in progress.
let cached = null;
const base = () => process.env.AIRTEL_BASE_URL || 'https://openapiuat.airtel.africa';
const country = () => process.env.AIRTEL_COUNTRY || 'RW';
const currency = () => process.env.AIRTEL_CURRENCY || 'RWF';

async function getToken() {
  if (cached && cached.expires > Date.now() + 30000) return cached.value;
  const res = await fetch(`${base()}/auth/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: '*/*' },
    body: JSON.stringify({ client_id: process.env.AIRTEL_CLIENT_ID, client_secret: process.env.AIRTEL_CLIENT_SECRET, grant_type: 'client_credentials' }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Airtel token failed (${res.status})`);
  const d = await res.json();
  cached = { value: d.access_token, expires: Date.now() + Number(d.expires_in) * 1000 };
  return cached.value;
}

const headers = async () => ({
  'Content-Type': 'application/json', Accept: '*/*',
  'X-Country': country(), 'X-Currency': currency(), Authorization: `Bearer ${await getToken()}`,
});

exports.requestToPay = async ({ reference, national, amount, message }) => {
  const res = await fetch(`${base()}/merchant/v1/payments/`, {
    method: 'POST',
    headers: await headers(),
    body: JSON.stringify({
      reference: message,
      subscriber: { country: country(), currency: currency(), msisdn: national }, // number WITHOUT country code
      transaction: { amount, country: country(), currency: currency(), id: reference },
    }),
    signal: AbortSignal.timeout(15000),
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok || (d.status && d.status.success === false)) throw new Error(`Airtel payment failed (${res.status})`);
  return { accepted: true };
};

exports.getStatus = async ({ reference }) => {
  const res = await fetch(`${base()}/standard/v1/payments/${reference}`, { headers: await headers(), signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Airtel status failed (${res.status})`);
  const t = ((await res.json()).data || {}).transaction || {};
  const map = { TS: 'SUCCESSFUL', TF: 'FAILED' };
  return { status: map[t.status] || 'PENDING', txnId: t.airtel_money_id || t.id, reason: t.message }; // no amount in this call
};
