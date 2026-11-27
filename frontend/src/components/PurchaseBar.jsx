// Add to cart + wishlist on the product page (FR9). Guests are sent to login. Sellers/admins do not see it.
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function PurchaseBar({ part }) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { setCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [qty, setQty] = useState(1);
  const [saved, setSaved] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const max = Math.min(10, part.stock);
  const isBuyer = user && user.role === 'buyer';

  useEffect(() => {
    if (isBuyer) api.get(`/wishlist/${part._id}`).then((r) => setSaved(r.data.saved)).catch(() => {});
  }, [isBuyer, part._id]);

  if (user && !isBuyer) return null;
  const needLogin = () => navigate('/login', { state: { from: location.pathname } });

  const add = async () => {
    if (!user) return needLogin();
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const r = await api.post('/cart/items', { partId: part._id, quantity: qty });
      setCount(r.data.count);
      setMsg({ type: 'ok', text: r.data.capped ? t('cart.cappedAtStock') : t('cart.added') });
    } catch (err) {
      setMsg({ type: 'error', text: errorText(err, i18n.language, t) });
    } finally {
      setBusy(false);
    }
  };

  const toggleWish = async () => {
    if (!user) return needLogin();
    try {
      if (saved) await api.delete(`/wishlist/${part._id}`); else await api.put(`/wishlist/${part._id}`);
      setSaved(!saved);
    } catch (err) {
      setMsg({ type: 'error', text: errorText(err, i18n.language, t) });
    }
  };

  const out = part.stock === 0;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {!out && (
          <div className="inline-flex items-center rounded-lg border border-road/30 bg-white" role="group" aria-label={t('cart.quantity')}>
            <button type="button" className="min-h-[48px] min-w-[48px] text-xl" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="-">−</button>
            <span className="min-w-[2.5rem] text-center font-bold" aria-live="polite">{qty}</span>
            <button type="button" className="min-h-[48px] min-w-[48px] text-xl" onClick={() => setQty((q) => Math.min(max, q + 1))} aria-label="+">+</button>
          </div>
        )}
        <button type="button" onClick={add} disabled={out || busy} className="min-h-[48px] flex-1 rounded-lg bg-brand hover:bg-brand-dark text-white px-5 font-bold disabled:opacity-50">
          {out ? t('parts.outOfStock') : busy ? t('common.loading') : t('cart.addToCart')}
        </button>
        <button type="button" onClick={toggleWish} aria-pressed={saved} className="min-h-[48px] rounded-lg border border-road/30 bg-white px-4 font-semibold">
          {saved ? '♥ ' : '♡ '}{saved ? t('wishlist.saved') : t('wishlist.save')}
        </button>
      </div>
      {msg.text && <p role={msg.type === 'error' ? 'alert' : 'status'} className={msg.type === 'error' ? 'text-red-800' : 'font-semibold text-green-800'}>{msg.text}</p>}
    </div>
  );
}
