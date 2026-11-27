// FR11: earnings (after the platform commission), withdrawals, sales and stock warnings.
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../../api/client';
import { formatRWF } from '../../utils/format';
import { formatDate } from '../../utils/orders';
import StatCard from '../../components/StatCard';
import BarChart from '../../components/BarChart';
import DataList from '../../components/DataList';
import WithdrawalBadge from '../../components/WithdrawalBadge';
import { Box, Check, Truck, Wallet, Wrench } from '../../components/Icons';

export default function SellerOverview() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [s, setS] = useState(null);
  const [e, setE] = useState(null);
  const [wd, setWd] = useState([]);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [params, setParams] = useSearchParams();

  const load = useCallback(() => {
    Promise.all([api.get('/seller/stats'), api.get('/seller/earnings'), api.get('/seller/withdrawals', { params: { limit: 5 } })])
      .then(([a, b, c]) => { setS(a.data); setE(b.data); setWd(c.data.items); })
      .catch((err) => setError(errorText(err, lang, t)));
  }, [lang, t]);
  useEffect(() => { load(); }, [load]);

  // The header "Withdraw" button comes here with ?withdraw=1: open the form, or explain why not
  useEffect(() => {
    if (!e || params.get('withdraw') !== '1') return;
    if (e.withdrawable > 0) { setOpen(true); setMsg(''); } else setMsg(t('seller.earn.disabledTip'));
    setParams({}, { replace: true });
  }, [e, params, setParams, t]);

  const withdraw = async (ev) => {
    ev.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      await api.post('/seller/withdrawals', { phone });
      setOpen(false);
      setPhone('');
      setMsg(t('seller.earn.requested'));
      load();
    } catch (err) {
      setMsg(errorText(err, lang, t));
    } finally {
      setBusy(false);
    }
  };

  if (!s || !e) return <p aria-busy="true">{error || t('common.loading')}</p>;
  const rate = Math.round(e.commissionRate * 1000) / 10;
  const none = e.withdrawable === 0;
  const warn = e.pendingRelease > 0
    ? t('seller.earn.pendingRelease', { amount: formatRWF(e.pendingRelease) })
    : e.available > 0 && e.available < e.minWithdrawal ? t('seller.earn.belowMin', { min: formatRWF(e.minWithdrawal) }) : null;
  const big = 'mt-1.5 text-xl font-extrabold tracking-tight text-ink';

  const columns = [
    { key: 'date', label: t('admin.wd.date'), render: (w) => formatDate(w.createdAt) },
    { key: 'net', label: t('admin.wd.net'), align: 'right', render: (w) => <b>{formatRWF(w.netPayout)}</b> },
    { key: 'status', label: t('orders.statusLabel'), render: (w) => <WithdrawalBadge status={w.status} /> },
    { key: 'ref', label: t('seller.wd.reference'), render: (w) => w.reference || (w.status === 'rejected' && w.rejectReason) || '—' },
  ];

  return (
    <div className="space-y-6">
      {/* Earnings */}
      <section className="card overflow-hidden">
        <div className="grid divide-y divide-line md:grid-cols-4 md:divide-x md:divide-y-0">
          <div className="p-6"><p className="text-sm font-medium text-slate-600">{t('seller.earn.available')}</p><p className={big}>{formatRWF(e.available)}</p></div>
          <div className="p-6"><p className="meta">{t('seller.earn.open')}</p><p className={big}>{formatRWF(e.openWithdrawals)}</p></div>
          <div className="p-6"><p className="meta">{t('seller.earn.net', { rate })}</p><p className={big}>{formatRWF(e.earnedNet)}</p></div>
          <div className="p-6">
            <p className="meta">{t('seller.earn.withdrawable')}</p><p className={big}>{formatRWF(e.withdrawable)}</p>
            <span title={none ? t('seller.earn.disabledTip') : ''} className="mt-3 block">
              <button type="button" disabled={none} onClick={() => { setOpen(true); setMsg(''); }}
                className="btn-primary w-full disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:opacity-100">{t('seller.earn.withdraw')}</button>
            </span>
          </div>
        </div>
        {warn && <div role="status" className="border-t border-amber-200 bg-amber-50 px-6 py-3 text-sm text-amber-800">{warn}</div>}
        <p className="border-t border-line px-6 py-3 text-sm text-slate-500">{t('seller.earn.helper')}</p>
      </section>

      {msg && <p role="status" className="rounded-lg border border-line bg-white p-3">{msg}</p>}
      {open && (
        <form onSubmit={withdraw} className="card space-y-3 p-5" noValidate>
          <p className="font-semibold text-ink">{t('seller.earn.confirmTitle', { amount: formatRWF(e.withdrawable) })}</p>
          <label className="block"><span className="mb-1 block text-sm font-medium">{t('seller.earn.momo')}</span>
            <input type="tel" inputMode="numeric" required placeholder="078XXXXXXX" value={phone} onChange={(ev) => setPhone(ev.target.value)} className="min-h-[48px] w-full rounded-lg border border-slate-300 px-4 text-base" /></label>
          <div className="flex gap-3"><button type="submit" disabled={busy} className="btn-primary">{busy ? t('common.loading') : t('seller.earn.send')}</button><button type="button" onClick={() => setOpen(false)} className="btn-outline">{t('common.cancel')}</button></div>
        </form>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard icon={Wallet} label={t('seller.stats.revenue')} value={formatRWF(s.revenue)} />
        <StatCard icon={Box} label={t('seller.stats.orders')} value={s.orders} />
        <StatCard icon={Check} label={t('seller.stats.units')} value={s.units} />
        <StatCard icon={Truck} label={t('seller.stats.toShip')} value={s.toShip} hint={s.toShip > 0 ? <Link to="/seller/orders" className="font-semibold text-brand">{t('seller.tabs.orders')} →</Link> : null} />
        <StatCard icon={Wrench} label={t('seller.stats.parts')} value={s.partsCount} />
      </div>

      <section className="card p-5"><BarChart data={s.byDay} label={t('seller.stats.last30')} /></section>

      <section className="card p-5">
        <h2 className="meta mb-3">{t('seller.stats.lowStock')}</h2>
        {s.lowStock.length === 0 ? <p className="text-slate-500">{t('seller.stats.noLow')}</p> : (
          <ul className="space-y-1">{s.lowStock.map((p) => <li key={p._id} className="flex justify-between gap-3"><span>{p.name[lang]}</span><span className={p.stock === 0 ? 'font-mono font-bold text-red-700' : 'font-mono font-semibold'}>{p.stock}</span></li>)}</ul>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="meta">{t('seller.wd.title')}</h2>
          <button type="button" disabled={none} onClick={() => { setOpen(true); setMsg(''); window.scrollTo({ top: 0, behavior: 'smooth' }); }} title={none ? t('seller.earn.disabledTip') : ''}
            className="btn-primary min-h-[44px] px-4 text-sm disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:opacity-100"><Wallet className="h-4 w-4" />{t('seller.earn.withdraw')}</button>
        </div>
        <DataList columns={columns} rows={wd} rowKey={(w) => w._id} empty={t('seller.wd.empty')} />
      </section>
    </div>
  );
}
