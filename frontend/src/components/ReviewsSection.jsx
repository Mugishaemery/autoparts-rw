// FR16: reviews list + a form for buyers who bought and paid for this part.
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/orders';
import StarRating from './StarRating';

export default function ReviewsSection({ partId }) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [can, setCan] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const isBuyer = user && user.role === 'buyer';

  const load = useCallback(() => {
    api.get(`/reviews/part/${partId}`).then((r) => setData(r.data)).catch(() => {});
    if (isBuyer) {
      api.get(`/reviews/can-review/${partId}`).then((r) => {
        setCan(r.data.canReview);
        if (r.data.myReview) { setRating(r.data.myReview.rating); setComment(r.data.myReview.comment || ''); }
      }).catch(() => {});
    }
  }, [partId, isBuyer]);

  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setMsg({ type: 'error', text: t('reviews.pickRating') });
    setBusy(true);
    try {
      await api.post('/reviews', { partId, rating, comment });
      setMsg({ type: 'ok', text: t('reviews.thanks') });
      load();
    } catch (err) {
      setMsg({ type: 'error', text: errorText(err, i18n.language, t) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="reviews" className="space-y-4 rounded-lg border border-line bg-white p-4">
      <h2 className="font-bold">
        {t('reviews.title')} {data && data.ratingCount > 0 && <span className="font-normal">· <StarRating value={data.ratingAvg} /> {data.ratingAvg} ({data.ratingCount})</span>}
      </h2>

      {isBuyer && (can ? (
        <form onSubmit={submit} className="space-y-2 rounded-lg bg-paper p-3">
          <p className="font-semibold">{t('reviews.write')}</p>
          <StarRating value={rating} onChange={setRating} />
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} rows={3}
            placeholder={t('reviews.comment')} aria-label={t('reviews.comment')} className="w-full rounded-lg border border-road/30 p-3 text-base" />
          <button type="submit" disabled={busy} className="min-h-[48px] rounded-lg bg-brand hover:bg-brand-dark px-5 font-semibold text-white disabled:opacity-60">{t('reviews.submit')}</button>
          {msg.text && <p role={msg.type === 'error' ? 'alert' : 'status'} className={msg.type === 'error' ? 'text-red-800' : 'font-semibold text-green-800'}>{msg.text}</p>}
        </form>
      ) : <p className="text-sm text-road/70">{t('reviews.mustBuy')}</p>)}

      {data && data.items.length === 0 && <p className="text-road/70">{t('reviews.none')}</p>}
      <ul className="space-y-3">
        {data && data.items.map((r) => (
          <li key={r._id} className="border-b border-line pb-3">
            <p><StarRating value={r.rating} /> <span className="font-semibold">{r.name}</span> <span className="text-sm text-road/60">{formatDate(r.createdAt)}</span></p>
            {r.comment && <p className="mt-1 whitespace-pre-wrap">{r.comment}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
