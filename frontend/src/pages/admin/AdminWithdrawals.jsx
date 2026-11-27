// Seller payout requests. "Approve & Pay" = the admin has SENT the net amount by mobile money and records it here.
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../../api/client';
import { formatRWF } from '../../utils/format';
import { formatDate } from '../../utils/orders';
import DataList from '../../components/DataList';
import Pager from '../../components/Pager';
import WithdrawalBadge from '../../components/WithdrawalBadge';

export default function AdminWithdrawals() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(() => {
    api.get('/admin/withdrawals', { params: { page, limit: 10, ...(status ? { status } : {}) } }).then((r) => setData(r.data)).catch((e) => setError(errorText(e, lang, t)));
  }, [page, status, lang, t]);
  useEffect(() => { load(); }, [load]);

  const act = async (w, body) => {
    setBusy(w._id);
    setError('');
    try { await api.patch(`/admin/withdrawals/${w._id}`, body); load(); } catch (e) { setError(errorText(e, lang, t)); } finally { setBusy(''); }
  };
  const pay = (w) => {
    const ref = window.prompt(t('admin.wd.payPrompt', { amount: formatRWF(w.netPayout), phone: w.momoPhone }));
    if (ref !== null) act(w, { action: 'pay', reference: ref });
  };
  const reject = (w) => {
    const reason = window.prompt(t('admin.wd.rejectPrompt'));
    if (reason !== null) act(w, { action: 'reject', reason });
  };

  const rate = data ? Math.round(data.commissionRate * 1000) / 10 : 5;
  const columns = [
    { key: 'date', label: t('admin.wd.date'), render: (w) => formatDate(w.createdAt) },
    { key: 'seller', label: t('admin.wd.seller'), render: (w) => <span className="font-semibold text-ink">{w.seller && (w.seller.shopName || w.seller.name)}<br /><span className="font-mono text-sm font-normal text-slate-500">{w.momoPhone} · {w.provider === 'mtn' ? 'MTN' : 'Airtel'}</span></span> },
    { key: 'gross', label: t('admin.wd.gross'), align: 'right', render: (w) => formatRWF(w.grossSale) },
    { key: 'commission', label: t('admin.wd.commission', { rate }), align: 'right', render: (w) => formatRWF(w.commission) },
    { key: 'net', label: t('admin.wd.net'), align: 'right', render: (w) => <b className="text-ink">{formatRWF(w.netPayout)}</b> },
    { key: 'status', label: t('orders.statusLabel'), render: (w) => <WithdrawalBadge status={w.status} /> },
    { key: 'actions', label: t('admin.wd.actions'), render: (w) => (w.status === 'pending' || w.status === 'approved') ? (
      <span className="flex flex-wrap gap-2">
        <button type="button" disabled={busy === w._id} onClick={() => pay(w)} className="btn-primary min-h-[44px] px-4 text-sm">{t('admin.wd.approvePay')}</button>
        <button type="button" disabled={busy === w._id} onClick={() => reject(w)} className="btn-outline min-h-[44px] px-4 text-sm text-red-700">{t('admin.wd.reject')}</button>
      </span>
    ) : <span className="text-sm text-slate-500">{w.paidAt ? formatDate(w.paidAt) : '—'}{w.reference ? ` · ${w.reference}` : ''}</span> },
  ];

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">{t('admin.wd.help')}</p>
      <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label={t('orders.statusLabel')} className="min-h-[48px] rounded-lg border border-slate-300 bg-white px-3">
        <option value="">{t('admin.allStatuses')}</option>
        {['pending', 'paid', 'rejected'].map((s) => <option key={s} value={s}>{t(`seller.wd.${s}`)}</option>)}
      </select>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!data ? <p aria-busy="true">{t('common.loading')}</p> : (<><DataList columns={columns} rows={data.items} rowKey={(w) => w._id} empty={t('admin.wd.empty')} /><Pager page={page} pages={data.pages} onChange={setPage} /></>)}
    </div>
  );
}
