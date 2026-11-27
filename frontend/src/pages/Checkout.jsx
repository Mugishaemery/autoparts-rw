// FR9: Checkout step 1: district (decides the delivery fee), address and phone.
// The server calculates every price: Subtotal (parts) + Delivery fee = Total. The 5% commission is NOT added here:
// it is taken from the seller's share of the parts price only.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { useCart } from '../context/CartContext';
import { PROVINCES } from '../utils/districts';
import { formatRWF } from '../utils/format';

const field = 'min-h-[48px] w-full rounded-lg border border-slate-300 bg-white px-4 text-base';

export default function Checkout() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const navigate = useNavigate();
  const { setCount } = useCart();
  const [cart, setCart] = useState(null);
  const [form, setForm] = useState({ district: '', deliveryAddress: '', phone: '' });
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get('/cart').then((r) => setCart(r.data)).catch((e) => setError(errorText(e, lang, t))); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Price preview when the district changes
  useEffect(() => {
    if (!form.district) { setQuote(null); return; }
    api.get('/orders/quote', { params: { district: form.district } }).then((r) => setQuote(r.data)).catch(() => setQuote(null));
  }, [form.district]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const r = await api.post('/orders/checkout', form);
      setCount(0); // the cart is now empty
      navigate(`/pay/${r.data.checkoutId}`, { state: { phone: form.phone } });
    } catch (err) {
      setError(errorText(err, lang, t));
    } finally {
      setBusy(false);
    }
  };

  if (!cart) return <p className="p-6 text-center">{error || t('common.loading')}</p>;
  if (cart.items.length === 0) return <p className="p-6 text-center">{t('cart.empty')} <Link to="/parts" className="font-semibold underline">{t('parts.title')}</Link></p>;

  return (
    <div className="wrap max-w-xl space-y-5 py-8">
      <h1 className="text-2xl font-bold">{t('checkout.title')}</h1>

      <section className="card p-5">
        <h2 className="meta mb-3">{t('checkout.summary')}</h2>
        <ul className="space-y-1">
          {cart.items.map(({ part, quantity, lineTotal }) => (
            <li key={part._id} className="flex justify-between gap-3"><span>{part.name[lang]} × {quantity}</span><span className="font-semibold">{formatRWF(lineTotal)}</span></li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-line pt-4">
          <div className="flex justify-between"><dt className="meta">{t('checkout.subtotal')}</dt><dd className="font-semibold">{formatRWF(cart.total)}</dd></div>
          <div className="flex justify-between gap-3">
            <dt className="meta">{t('checkout.deliveryFee')}{quote ? <span className="block normal-case tracking-normal text-slate-500">{t('checkout.perShop', { shops: quote.shops, fee: formatRWF(quote.perShop) })}</span> : null}</dt>
            <dd className="font-semibold">{quote ? formatRWF(quote.deliveryFee) : <span className="text-sm font-normal text-slate-500">{t('checkout.pickDistrict')}</span>}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-3 text-xl font-extrabold text-ink"><dt>{t('cart.total')}</dt><dd>{formatRWF(quote ? quote.total : cart.total)}</dd></div>
        </dl>
      </section>

      <form onSubmit={submit} className="space-y-4" noValidate>
        <label className="block">
          <span className="mb-1 block font-medium">{t('checkout.district')}</span>
          <select required className={field} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
            <option value="">—</option>
            {Object.entries(PROVINCES).map(([province, list]) => (
              <optgroup key={province} label={province}>{list.map((d) => <option key={d} value={d}>{d}</option>)}</optgroup>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block font-medium">{t('checkout.address')}</span>
          <textarea required minLength={5} maxLength={200} rows={3} className="w-full rounded-lg border border-slate-300 bg-white p-3 text-base"
            value={form.deliveryAddress} onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })} />
          <span className="text-sm text-slate-500">{t('checkout.addressHint')}</span>
        </label>
        <label className="block">
          <span className="mb-1 block font-medium">{t('checkout.phone')}</span>
          <input type="tel" inputMode="numeric" required placeholder="078XXXXXXX" className={field} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </label>
        {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-900">{error}</p>}
        <button type="submit" disabled={busy || !cart.canCheckout || !form.district} className="btn-primary min-h-[56px] w-full text-lg">{busy ? t('common.loading') : t('checkout.placeOrder')}</button>
      </form>
    </div>
  );
}
