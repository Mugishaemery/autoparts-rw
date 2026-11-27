// FR9: Cart. Prices and totals come from the server. Big buttons, cards on mobile.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { useCart } from '../context/CartContext';
import { formatRWF } from '../utils/format';
import PartImage from '../components/PartImage';

export default function Cart() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { setCount } = useCart();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const apply = (d) => { setData(d); setCount(d.count); };
  const run = async (fn) => {
    setBusy(true);
    setError('');
    try { apply((await fn()).data); } catch (e) { setError(errorText(e, lang, t)); } finally { setBusy(false); }
  };

  useEffect(() => { run(() => api.get('/cart')); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data) return <p className="p-6 text-center" aria-busy="true">{error || t('common.loading')}</p>;

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-6">
      <h1 className="text-2xl font-bold">{t('cart.title')}</h1>
      {error && <p role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-red-900">{error}</p>}

      {data.items.length === 0 ? (
        <div className="space-y-4 py-10 text-center">
          <p>{t('cart.empty')}</p>
          <Link to="/parts" className="inline-flex min-h-[48px] items-center rounded-lg bg-brand hover:bg-brand-dark text-white px-6 font-bold">{t('cart.continueShopping')}</Link>
        </div>
      ) : (
        <>
          <ul className="space-y-3">
            {data.items.map(({ part, quantity, lineTotal, available }) => (
              <li key={part._id} className="flex gap-3 rounded-lg border border-line bg-white p-3">
                <PartImage part={part} className="h-20 w-20 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Link to={`/parts/${part._id}`} className="font-semibold">{part.name[lang]}</Link>
                  <p className="text-sm text-road/70">{part.shop} · {formatRWF(part.price)}</p>
                  {!available && <p role="alert" className="text-sm font-semibold text-red-800">{part.stock === 0 ? t('parts.outOfStock') : t('cart.stockWarn', { count: part.stock })}</p>}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center rounded-lg border border-road/30" role="group" aria-label={t('cart.quantity')}>
                      <button type="button" disabled={busy || quantity <= 1} onClick={() => run(() => api.patch(`/cart/items/${part._id}`, { quantity: quantity - 1 }))} className="min-h-[48px] min-w-[48px] text-xl disabled:opacity-40" aria-label="-">−</button>
                      <span className="min-w-[2rem] text-center font-bold">{quantity}</span>
                      <button type="button" disabled={busy || quantity >= Math.min(10, part.stock)} onClick={() => run(() => api.patch(`/cart/items/${part._id}`, { quantity: quantity + 1 }))} className="min-h-[48px] min-w-[48px] text-xl disabled:opacity-40" aria-label="+">+</button>
                    </div>
                    <span className="font-bold">{formatRWF(lineTotal)}</span>
                    <button type="button" disabled={busy} onClick={() => run(() => api.delete(`/cart/items/${part._id}`))} className="min-h-[48px] rounded-lg border border-road/30 px-3 font-semibold">{t('cart.remove')}</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between rounded-lg bg-ink p-4 text-white">
            <span className="font-semibold">{t('cart.subtotal')}</span>
            <span className="text-xl font-extrabold">{formatRWF(data.total)}</span>
          </div>
          <p className="text-sm text-slate-500">{t('cart.deliveryNote')}</p>

          {data.canCheckout ? (
            <Link to="/checkout" className="flex min-h-[56px] items-center justify-center rounded-lg bg-brand hover:bg-brand-dark text-white text-lg font-bold">{t('cart.checkout')}</Link>
          ) : (
            <p role="alert" className="text-center text-red-800">{t('cart.fixItems')}</p>
          )}
        </>
      )}
    </div>
  );
}
