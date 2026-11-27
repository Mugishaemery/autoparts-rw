// Product card: light image area + floating heart, SKU (mono), title, gold stars, big price, stock pill, full-width Add to cart.
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCategories } from '../context/CategoriesContext';
import { formatRWF } from '../utils/format';
import FitBadge from './FitBadge';
import PartImage from './PartImage';
import StarRating from './StarRating';
import { Cart, Heart } from './Icons';

export default function PartCard({ part }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { user } = useAuth();
  const { setCount } = useCart();
  const { label } = useCategories();
  const navigate = useNavigate();
  const location = useLocation();
  const [saved, setSaved] = useState(false);
  const [added, setAdded] = useState(false);
  const [busy, setBusy] = useState(false);
  const out = part.stock === 0;
  const canBuy = !user || user.role === 'buyer'; // sellers and admins do not buy
  const needLogin = () => navigate('/login', { state: { from: location.pathname + location.search } });

  const add = async () => {
    if (!user) return needLogin();
    setBusy(true);
    try {
      setCount((await api.post('/cart/items', { partId: part._id, quantity: 1 })).data.count);
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch { /* the product page shows the detailed error */ } finally { setBusy(false); }
  };
  const heart = async () => {
    if (!user) return needLogin();
    try { if (saved) await api.delete(`/wishlist/${part._id}`); else await api.put(`/wishlist/${part._id}`); setSaved(!saved); } catch { /* ignore */ }
  };

  return (
    <article className="card flex flex-col overflow-hidden transition hover:shadow-lg">
      <div className="relative bg-slate-100">
        <Link to={`/parts/${part._id}`} className="block"><PartImage part={part} className="aspect-[4/3] w-full" /></Link>
        {canBuy && (
          <button type="button" onClick={heart} aria-pressed={saved} aria-label={saved ? t('wishlist.saved') : t('wishlist.save')}
            className={`absolute right-3 top-3 flex h-12 w-12 items-center justify-center rounded-full bg-white shadow ${saved ? 'text-red-500' : 'text-slate-500 hover:text-red-500'}`}>
            <Heart className="h-5 w-5" filled={saved} />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="meta">{part.oemNumber}</p>
        <h3 className="font-bold leading-snug text-ink"><Link to={`/parts/${part._id}`} className="hover:text-brand">{part.name[lang]}</Link></h3>
        <p className="text-sm text-slate-500">{label(part.category)} · {part.shop}</p>
        <FitBadge fits={part.fits} />
        <p className="flex items-center gap-2 text-sm">
          {part.ratingCount > 0 ? <><StarRating value={part.ratingAvg} /><span className="text-slate-500">({part.ratingCount})</span></> : <span className="meta">{t('parts.noReviews')}</span>}
        </p>
        <p className="mt-auto pt-1 text-xl font-extrabold tracking-tight text-ink">{formatRWF(part.price)}</p>
        <p>
          <span className={`inline-block rounded-full px-2.5 py-1 font-mono text-[11px] uppercase tracking-widest ${out ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
            {out ? t('parts.outOfStock') : t('parts.inStockCount', { count: part.stock })}
          </span>
        </p>
        {canBuy && (
          <button type="button" onClick={add} disabled={out || busy} className="btn-primary mt-1 w-full">
            <Cart className="h-5 w-5" />{added ? t('cart.added') : t('cart.addToCart')}
          </button>
        )}
      </div>
    </article>
  );
}
