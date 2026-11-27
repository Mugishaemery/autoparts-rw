// FR12: platform numbers. Revenue = the 5% commission; delivery fees are counted separately; payouts waiting for the admin.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../../api/client';
import { formatRWF } from '../../utils/format';
import StatCard from '../../components/StatCard';
import BarChart from '../../components/BarChart';
import { Box, Coins, Truck, User, Wallet, Wrench } from '../../components/Icons';

export default function AdminOverview() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [a, setA] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/admin/analytics').then((r) => setA(r.data)).catch((e) => setError(errorText(e, lang, t))); }, [lang, t]);

  if (!a) return <p aria-busy="true">{error || t('common.loading')}</p>;
  const orderTotal = Object.values(a.orders).reduce((n, c) => n + c, 0);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard icon={Coins} label={t('admin.stats.platformRevenue', { rate: 5 })} value={formatRWF(a.platformRevenue)} hint={t('admin.stats.platformHint')} />
        <StatCard icon={Truck} label={t('admin.stats.deliveryRevenue')} value={formatRWF(a.deliveryRevenue)} hint={t('admin.stats.deliveryHint')} />
        <StatCard icon={Wallet} label={t('admin.stats.pendingPayouts')} value={formatRWF(a.pendingPayouts)}
          hint={a.pendingPayoutCount > 0 ? <Link to="/admin/withdrawals" className="font-semibold text-brand">{t('admin.stats.requests', { count: a.pendingPayoutCount })} →</Link> : t('admin.stats.noRequests')} />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={User} label={t('admin.stats.users')} value={a.users.total} hint={`${t('admin.roles.buyer')} ${a.users.buyer} · ${t('admin.roles.seller')} ${a.users.seller} · ${t('admin.roles.admin')} ${a.users.admin}`} />
        <StatCard icon={Wrench} label={t('admin.stats.parts')} value={a.parts} />
        <StatCard icon={Box} label={t('admin.stats.orders')} value={orderTotal} hint={`${t('admin.stats.payments')}: ${a.successfulPayments}`} />
        <StatCard icon={Wallet} label={t('admin.stats.revenue')} value={formatRWF(a.revenue)} hint={`${a.paidOrders} ${t('seller.stats.orders')}`} />
      </div>
      <section className="card p-5"><BarChart data={a.byDay} label={t('admin.stats.revenue30')} /></section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-5">
          <h2 className="meta mb-3">{t('admin.stats.byStatus')}</h2>
          <ul className="space-y-1">{['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((s) => <li key={s} className="flex justify-between"><span>{t(`orders.status.${s}`)}</span><b className="font-mono">{a.orders[s] || 0}</b></li>)}</ul>
        </section>
        <section className="card p-5">
          <h2 className="meta mb-3">{t('admin.stats.topParts')}</h2>
          {a.topParts.length === 0 ? <p className="text-slate-500">—</p> : <ul className="space-y-1">{a.topParts.map((p) => <li key={p._id} className="flex justify-between gap-3"><span>{p.name[lang]}</span><b className="font-mono">{t('admin.stats.sold', { count: p.sold })}</b></li>)}</ul>}
        </section>
      </div>
    </div>
  );
}
