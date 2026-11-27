// Wishlist: saved parts. "Move to cart" adds the part and removes it from the wishlist.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { useCart } from '../context/CartContext';
import { formatRWF } from '../utils/format';
import PartImage from '../components/PartImage';

export default function Wishlist() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { setCount } = useCart();
  const [parts, setParts] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.get('/wishlist').then((r) => setParts(r.data.parts)).catch((e) => setError(errorText(e, lang, t)));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const remove = async (id) => { await api.delete(`/wishlist/${id}`).catch(() => {}); load(); };
  const move = async (id) => {
    try {
      const r = await api.post('/cart/items', { partId: id, quantity: 1 });
      setCount(r.data.count);
      await remove(id);
    } catch (e) { setError(errorText(e, lang, t)); }
  };

  if (!parts) return <p className="p-6 text-center">{error || t('common.loading')}</p>;
  return (
    <div className="mx-auto max-w-5xl space-y-4 px-4 py-6">
      <h1 className="text-2xl font-bold">{t('wishlist.title')}</h1>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      {parts.length === 0 && <p className="py-10 text-center">{t('wishlist.empty')} <Link to="/parts" className="font-semibold underline">{t('parts.title')}</Link></p>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {parts.map((p) => (
          <article key={p._id} className="flex flex-col overflow-hidden rounded-lg border border-line bg-white">
            <PartImage part={p} className="h-36 w-full" />
            <div className="flex flex-1 flex-col gap-2 p-4">
              <Link to={`/parts/${p._id}`} className="font-semibold">{p.name[lang]}</Link>
              <p className="text-lg font-bold">{formatRWF(p.price)}</p>
              <div className="mt-auto grid grid-cols-2 gap-2">
                <button type="button" disabled={p.stock === 0} onClick={() => move(p._id)} className="min-h-[48px] rounded-lg bg-brand hover:bg-brand-dark text-white font-bold disabled:opacity-50">{p.stock === 0 ? t('parts.outOfStock') : t('wishlist.moveToCart')}</button>
                <button type="button" onClick={() => remove(p._id)} className="min-h-[48px] rounded-lg border border-road/30 font-semibold">{t('cart.remove')}</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
