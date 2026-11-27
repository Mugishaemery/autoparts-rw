// FR10: one order: progress, items, pay now, cancel. Sellers/admins also see the delivery details and the ship/deliver buttons.
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatRWF } from '../utils/format';
import { orderCode } from '../utils/orders';
import OrderTimeline from '../components/OrderTimeline';
import StatusBadge from '../components/StatusBadge';

export default function OrderDetails() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.get(`/orders/${id}`).then((r) => setOrder(r.data.order)).catch((e) => setError(errorText(e, lang, t)));
  }, [id, lang, t]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn) => {
    setBusy(true);
    setError('');
    try { await fn(); load(); } catch (e) { setError(errorText(e, lang, t)); } finally { setBusy(false); }
  };

  if (!order) return <p className="p-6 text-center" aria-busy="true">{error || t('common.loading')}</p>;

  const isBuyer = user.role === 'buyer';
  const unpaid = order.status === 'pending' && order.paymentStatus !== 'paid';
  // seller: hand over for delivery.  admin: also mark delivered (this RELEASES the seller's money).
  const next = (user.role === 'admin' ? { confirmed: 'shipped', shipped: 'delivered' } : { confirmed: 'shipped' })[order.status];
  const subtotal = order.subtotal === undefined ? order.totalAmount : order.subtotal;

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
      <p className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-2xl font-bold">{t('orders.order')} #{orderCode(order._id)}</span>
        <StatusBadge status={order.status} />
      </p>
      {error && <p role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-red-900">{error}</p>}

      <section className="rounded-lg border border-line bg-white p-4">
        <h2 className="mb-3 font-bold">{t('orders.progress')}</h2>
        <OrderTimeline status={order.status} history={order.statusHistory} />
      </section>

      <section className="rounded-lg border border-line bg-white p-4">
        <ul className="space-y-2">
          {order.items.map((i) => (
            <li key={i.part} className="flex justify-between gap-3">
              <span><Link to={`/parts/${i.part}`} className="font-semibold">{i.name[lang]}</Link> × {i.quantity}</span>
              <span>{formatRWF(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-line pt-3">
          <div className="flex justify-between"><dt className="meta">{t('checkout.subtotal')}</dt><dd>{formatRWF(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="meta">{t('checkout.deliveryFee')}{order.district ? ` · ${order.district}` : ''}</dt><dd>{formatRWF(order.deliveryFee || 0)}</dd></div>
          <div className="flex justify-between pt-1 text-lg font-extrabold text-ink"><dt>{t('cart.total')}</dt><dd>{formatRWF(order.totalAmount)}</dd></div>
          {!isBuyer && order.sellerNet !== undefined && (
            <>
              <div className="flex justify-between border-t border-line pt-2 text-sm"><dt className="meta">{t('orders.commission', { rate: Math.round((order.commissionRate || 0) * 1000) / 10 })}</dt><dd>{formatRWF(order.commissionAmount || 0)}</dd></div>
              <div className="flex justify-between text-sm"><dt className="meta">{t('orders.sellerNet')}</dt><dd className="font-semibold">{formatRWF(order.sellerNet || 0)}</dd></div>
            </>
          )}
        </dl>
        <p className="mt-1 text-sm text-road/70">{t(`orders.pay.${order.paymentStatus}`)} · {order.seller && (order.seller.shopName || order.seller.name)}</p>
      </section>

      <section className="rounded-lg border border-line bg-white p-4">
        <h2 className="mb-1 font-bold">{t('orders.deliveryTo')}</h2>
        <p className="whitespace-pre-wrap">{order.deliveryAddress}</p>
        <p>{order.phone}</p>
      </section>

      {isBuyer && unpaid && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Link to={`/pay/${order.checkoutId}`} className="flex min-h-[56px] items-center justify-center rounded-lg bg-brand hover:bg-brand-dark text-white text-lg font-bold">{t('orders.payNow')}</Link>
          <button type="button" disabled={busy} className="min-h-[56px] rounded-lg border border-road/30 bg-white font-semibold"
            onClick={() => window.confirm(t('orders.cancelConfirm')) && act(() => api.post(`/orders/${order._id}/cancel`))}>{t('orders.cancel')}</button>
        </div>
      )}
      {isBuyer && order.status === 'shipped' && (
        <div className="space-y-2">
          <button type="button" disabled={busy} onClick={() => window.confirm(t('orders.receivedConfirm')) && act(() => api.post(`/orders/${order._id}/received`))} className="btn-primary min-h-[56px] w-full text-lg">{t('orders.confirmReceived')}</button>
          <p className="text-sm text-slate-500">{t('orders.receivedHint')}</p>
        </div>
      )}
      {isBuyer && order.paymentStatus === 'paid' && <p className="text-sm text-road/70">{t('orders.reviewHint')}</p>}

      {!isBuyer && next && (
        <button type="button" disabled={busy} onClick={() => act(() => api.patch(`/orders/${order._id}/status`, { status: next }))}
          className="min-h-[56px] w-full rounded-lg bg-ink text-lg font-bold text-white disabled:opacity-60">
          {next === 'shipped' ? t('orders.markShipped') : t('orders.markDelivered')}
        </button>
      )}
    </div>
  );
}
