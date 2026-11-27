// FR11: orders for my shop. Open an order to mark it shipped / delivered.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../../api/client';
import { formatRWF } from '../../utils/format';
import { formatDate, orderCode } from '../../utils/orders';
import DataList from '../../components/DataList';
import Pager from '../../components/Pager';
import StatusBadge from '../../components/StatusBadge';

export default function SellerOrders() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/orders/seller', { params: { page, limit: 10, ...(status ? { status } : {}) } }).then((r) => setData(r.data)).catch((e) => setError(errorText(e, lang, t)));
  }, [page, status, lang, t]);

  const columns = [
    { key: 'code', label: t('orders.order'), render: (o) => <b>#{orderCode(o._id)}</b> },
    { key: 'date', label: t('orders.date'), render: (o) => formatDate(o.createdAt) },
    { key: 'buyer', label: t('seller.buyer'), render: (o) => o.buyer && o.buyer.name },
    { key: 'items', label: t('orders.items'), render: (o) => o.items.map((i) => `${i.name[lang]} × ${i.quantity}`).join(', ') },
    { key: 'total', label: t('cart.total'), render: (o) => formatRWF(o.totalAmount) },
    { key: 'status', label: t('orders.statusLabel'), render: (o) => <StatusBadge status={o.status} /> },
    { key: 'view', label: '', render: (o) => <Link to={`/orders/${o._id}`} className="inline-flex min-h-[48px] items-center rounded-lg border border-road/30 px-4 font-semibold">{t('orders.view')}</Link> },
  ];

  return (
    <div className="space-y-4">
      <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label={t('orders.statusLabel')} className="min-h-[48px] rounded-lg border border-road/30 bg-white px-3">
        <option value="">{t('admin.allStatuses')}</option>
        {['confirmed', 'shipped', 'delivered'].map((s) => <option key={s} value={s}>{t(`orders.status.${s}`)}</option>)}
      </select>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      {!data ? <p aria-busy="true">{t('common.loading')}</p> : (
        <>
          <DataList columns={columns} rows={data.items} rowKey={(o) => o._id} empty={t('seller.noOrders')} />
          <Pager page={page} pages={data.pages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
