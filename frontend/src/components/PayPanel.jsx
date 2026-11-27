// FR14: pay INSIDE the platform with MTN MoMo or Airtel Money. No redirect.
// 1) buyer types 078XXXXXXX  2) a prompt appears ON THE PHONE  3) buyer types the PIN there (we never see it)
// 4) this panel checks the result every 3 seconds  5) success -> receipt.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { formatRWF } from '../utils/format';

const POLL_MS = 3000;
const GIVE_UP_MS = 120000; // after 2 minutes we stop polling and offer "Check again"

export default function PayPanel({ checkoutId, total, defaultPhone = '' }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [provider, setProvider] = useState('mtn');
  const [phone, setPhone] = useState(defaultPhone);
  const [phase, setPhase] = useState('form'); // form | waiting | slow | success | failed
  const [paymentId, setPaymentId] = useState(null);
  const [payment, setPayment] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Choose MTN or Airtel automatically from the number
  const onPhone = (v) => {
    setPhone(v);
    const d = v.replace(/\D/g, '').replace(/^250/, '').replace(/^0/, '');
    if (/^7[89]/.test(d)) setProvider('mtn');
    if (/^7[23]/.test(d)) setProvider('airtel');
  };

  const start = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api.post('/payments/momo', { checkoutId, provider, phone });
      setPaymentId(res.data.payment.id);
      setPhase('waiting');
    } catch (err) {
      setError(errorText(err, i18n.language, t));
    } finally {
      setBusy(false);
    }
  };

  // Ask the server for the result every few seconds while waiting
  useEffect(() => {
    if (phase !== 'waiting' || !paymentId) return undefined;
    const started = Date.now();
    let stopped = false;
    const tick = async () => {
      try {
        const p = (await api.get(`/payments/${paymentId}`)).data.payment;
        if (stopped) return;
        if (p.status === 'success') { setPayment(p); setPhase('success'); }
        else if (p.status === 'failed') { setPayment(p); setPhase('failed'); }
        else if (Date.now() - started > GIVE_UP_MS) setPhase('slow');
      } catch { /* network problem: keep trying */ }
    };
    tick();
    const id = setInterval(tick, POLL_MS);
    return () => { stopped = true; clearInterval(id); };
  }, [phase, paymentId]);

  // Success: show the receipt after a short moment
  useEffect(() => {
    if (phase !== 'success') return undefined;
    const id = setTimeout(() => navigate(`/receipt/${paymentId}`), 2000);
    return () => clearTimeout(id);
  }, [phase, paymentId, navigate]);

  if (phase === 'waiting' || phase === 'slow') {
    return (
      <div role="status" className="space-y-3 rounded-lg border border-line bg-white p-5 text-center">
        <p className="text-lg font-bold">{phase === 'waiting' ? t('payment.waiting') : t('payment.slow')}</p>
        <p>{t('payment.pinNote')}</p>
        {phase === 'slow' && <button type="button" onClick={() => setPhase('waiting')} className="min-h-[48px] rounded-lg bg-brand hover:bg-brand-dark px-6 font-semibold text-white">{t('payment.checkAgain')}</button>}
      </div>
    );
  }
  if (phase === 'success') {
    return <p role="status" className="rounded-lg bg-green-50 border border-green-200 p-5 text-center text-lg font-bold text-green-900">✓ {t('payment.success')}</p>;
  }

  return (
    <form onSubmit={start} className="space-y-4 rounded-lg border border-line bg-white p-5" noValidate>
      <h2 className="text-lg font-bold">{t('payment.title')}</h2>

      {phase === 'failed' && (
        <p role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-red-900">
          {t('payment.failed', { reason: t(`payment.reasons.${payment && payment.failureReason}`, { defaultValue: t('payment.reasons.UNKNOWN') }) })}
        </p>
      )}

      <fieldset>
        <legend className="mb-2 font-medium">{t('payment.provider')}</legend>
        <div className="grid grid-cols-2 gap-3">
          {[['mtn', 'MTN MoMo'], ['airtel', 'Airtel Money']].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={provider === id} onClick={() => setProvider(id)}
              className={`min-h-[48px] rounded-lg border-2 font-semibold ${provider === id ? 'border-brand bg-brand/10' : 'border-line bg-white'}`}>{label}</button>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="mb-1 block font-medium">{t('payment.phoneLabel')}</span>
        <input type="tel" inputMode="numeric" autoComplete="tel" placeholder="078XXXXXXX" value={phone} onChange={(e) => onPhone(e.target.value)}
          className="min-h-[48px] w-full rounded-lg border border-road/30 px-4 text-base" />
        <span className="text-sm text-road/70">{t('payment.phoneHint')}</span>
      </label>

      <p className="rounded-lg bg-paper p-3 text-sm">{t('payment.pinNote')}</p>
      {error && <p role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-red-900">{error}</p>}

      <button type="submit" disabled={busy} className="min-h-[56px] w-full rounded-lg bg-brand hover:bg-brand-dark text-lg font-bold text-white disabled:opacity-60">
        {busy ? t('common.loading') : t('payment.payNow', { amount: formatRWF(total) })}
      </button>
    </form>
  );
}
