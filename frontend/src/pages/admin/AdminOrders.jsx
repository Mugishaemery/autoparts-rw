// Order fulfilment: delivery fee collected per order + status dropdown (Processing > Out for delivery > Delivered).
// "Delivered" releases the seller's money, so we ask before doing it.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../../api/client';
import { formatRWF } from '../../utils/format';
import { formatDate, orderCode } from '../../utils/orders';
import DataList from '../../components/DataList';
import Pager from '../../components/Pager';
import StatusBadge from '../../components/StatusBadge';

const STEPS = ['confirmed', 'shipped', 'delivered']; // shown as Processing, Out for delivery, Delivered

export default function AdminOrders() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.get('/admin/orders', { params: { page, limit: 10, ...(status ? { status } : {}) } }).then((r) => setData(r.data)).catch((e) => setError(errorText(e, lang, t)));
  }, [page, status, lang, t]);
  useEffect(() => { load(); }, [load]);

  const move = async (o, to) => {
    if (to === 'delivered' && !window.confirm(t('admin.ful.confirmDelivered', { amount: formatRWF(o.sellerNet || 0) }))) return;
    setError('');
    try { await api.patch(`/orders/${o._id}/status`, { status: to }); load(); } catch (e) { setError(errorText(e, lang, t)); }
  };

  const columns = [
    { key: 'code', label: t('orders.order'), render: (o) => <Link to={`/orders/${o._id}`} className="font-bold text-brand">#{orderCode(o._id)}</Link> },
    { key: 'date', label: t('orders.date'), render: (o) => formatDate(o.createdAt) },
    { key: 'buyer', label: t('seller.buyer'), render: (o) => o.buyer && o.buyer.name },
    { key: 'seller', label: t('parts.seller'), render: (o) => o.seller && (o.seller.shopName || o.seller.name) },
    { key: 'district', label: t('checkout.district'), render: (o) => o.district || '—' },
    { key: 'fee', label: t('admin.ful.deliveryFee'), align: 'right', render: (o) => <b className="text-ink">{formatRWF(o.deliveryFee || 0)}</b> },
    { key: 'total', label: t('cart.total'), align: 'right', render: (o) => formatRWF(o.totalAmount) },
    { key: 'status', label: t('orders.statusLabel'), render: (o) => !STEPS.includes(o.status) ? <StatusBadge status={o.status} /> : (
      <select value={o.status} onChange={(e) => move(o, e.target.value)} aria-label={t('orders.statusLabel')} disabled={o.status === 'delivered'} className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-2 text-sm font-semibold">
        {STEPS.map((s, i) => <option key={s} value={s} disabled={i !== STEPS.indexOf(o.status) + 1 && s !== o.status}>{t(`admin.ful.${s}`)}</option>)}
      </select>) },
  ];

  return (
    <div className="space-y-4">
      <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label={t('orders.statusLabel')} className="min-h-[48px] rounded-lg border border-slate-300 bg-white px-3">
        <option value="">{t('admin.allStatuses')}</option>
        {['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((s) => <option key={s} value={s}>{t(`orders.status.${s}`)}</option>)}
      </select>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!data ? <p aria-busy="true">{t('common.loading')}</p> : (<><DataList columns={columns} rows={data.items} rowKey={(o) => o._id} empty={t('orders.none')} /><Pager page={page} pages={data.pages} onChange={setPage} /></>)}
    </div>
  );
}
