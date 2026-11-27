// FR10: Order history. NFR1: a TABLE on tablet/desktop, CARDS on phones (no sideways scrolling).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { formatRWF } from '../utils/format';
import { formatDate, orderCode } from '../utils/orders';
import StatusBadge from '../components/StatusBadge';

export default function Orders() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/orders/mine', { params: { page, limit: 10 } }).then((r) => setData(r.data)).catch((e) => setError(errorText(e, lang, t)));
  }, [page, lang, t]);

  if (!data) return <p className="p-6 text-center" aria-busy="true">{error || t('common.loading')}</p>;
  const summary = (o) => o.items.map((i) => `${i.name[lang]} × ${i.quantity}`).join(', ');

  return (
    <div className="mx-auto max-w-5xl space-y-4 px-4 py-6">
      <h1 className="text-2xl font-bold">{t('orders.title')}</h1>
      {data.items.length === 0 && <p className="py-10 text-center">{t('orders.none')} <Link to="/parts" className="font-semibold underline">{t('parts.title')}</Link></p>}

      {/* Phones: cards */}
      <ul className="space-y-3 md:hidden">
        {data.items.map((o) => (
          <li key={o._id}>
            <Link to={`/orders/${o._id}`} className="block space-y-1 rounded-lg border border-line bg-white p-4">
              <p className="flex items-center justify-between"><span className="font-bold">#{orderCode(o._id)}</span><StatusBadge status={o.status} /></p>
              <p className="text-sm text-road/70">{formatDate(o.createdAt)} · {o.seller && (o.seller.shopName || o.seller.name)}</p>
              <p className="text-sm">{summary(o)}</p>
              <p className="font-bold">{formatRWF(o.totalAmount)} · <span className="text-sm font-normal">{t(`orders.pay.${o.paymentStatus}`)}</span></p>
            </Link>
          </li>
        ))}
      </ul>

      {/* Tablet and desktop: table */}
      {data.items.length > 0 && (
        <table className="hidden w-full text-left md:table">
          <thead><tr className="border-b border-line text-sm text-road/70">
            <th className="py-2">{t('orders.order')}</th><th>{t('orders.date')}</th><th>{t('orders.items')}</th><th>{t('cart.total')}</th><th>{t('orders.statusLabel')}</th><th></th>
          </tr></thead>
          <tbody>
            {data.items.map((o) => (
              <tr key={o._id} className="border-b border-line align-top">
                <td className="py-3 font-bold">#{orderCode(o._id)}</td>
                <td>{formatDate(o.createdAt)}</td>
                <td className="max-w-xs">{summary(o)}</td>
                <td className="font-semibold">{formatRWF(o.totalAmount)}<br /><span className="text-sm font-normal text-road/70">{t(`orders.pay.${o.paymentStatus}`)}</span></td>
                <td><StatusBadge status={o.status} /></td>
                <td><Link to={`/orders/${o._id}`} className="inline-flex min-h-[48px] items-center font-semibold underline">{t('orders.view')}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {data.pages > 1 && (
        <div className="flex items-center justify-between">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="min-h-[48px] rounded-lg border border-road/30 bg-white px-5 font-semibold disabled:opacity-40">{t('parts.prev')}</button>
          <span>{page} / {data.pages}</span>
          <button type="button" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} className="min-h-[48px] rounded-lg border border-road/30 bg-white px-5 font-semibold disabled:opacity-40">{t('parts.next')}</button>
        </div>
      )}
    </div>
  );
}
