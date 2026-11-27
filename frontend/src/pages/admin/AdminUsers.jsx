// FR12: manage users (block / unblock, change role).
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/orders';
import DataList from '../../components/DataList';
import Pager from '../../components/Pager';

export default function AdminUsers() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { const id = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(id); }, [q]);

  const load = useCallback(() => {
    api.get('/admin/users', { params: { page, limit: 10, ...(dq ? { q: dq } : {}), ...(role ? { role } : {}) } })
      .then((r) => setData(r.data)).catch((e) => setError(errorText(e, lang, t)));
  }, [page, dq, role, lang, t]);
  useEffect(() => { load(); }, [load]);

  const change = async (u, body) => {
    setError('');
    try { await api.patch(`/admin/users/${u._id}`, body); load(); } catch (e) { setError(errorText(e, lang, t)); }
  };

  const columns = [
    { key: 'name', label: t('seller.name'), render: (u) => <span className="font-semibold">{u.name}<br /><span className="text-sm font-normal text-road/70">{u.email}</span></span> },
    { key: 'role', label: t('admin.role'), render: (u) => (
      <select value={u.role} disabled={u._id === me.id} onChange={(e) => change(u, { role: e.target.value })} aria-label={t('admin.role')} className="min-h-[48px] rounded-lg border border-road/30 bg-white px-2">
        {['buyer', 'seller', 'admin'].map((r) => <option key={r} value={r}>{t(`admin.roles.${r}`)}</option>)}
      </select>) },
    { key: 'created', label: t('orders.date'), render: (u) => formatDate(u.createdAt) },
    { key: 'status', label: t('orders.statusLabel'), render: (u) => <span className={`font-semibold ${u.isActive ? 'text-green-800' : 'text-red-800'}`}>{u.isActive ? t('admin.active') : t('admin.blocked')}</span> },
    { key: 'actions', label: '', render: (u) => u._id === me.id ? <span className="text-sm text-road/70">{t('admin.cannotSelf')}</span> : (
      <button type="button" onClick={() => change(u, { isActive: !u.isActive })} className="min-h-[48px] rounded-lg border border-road/30 px-4 font-semibold">{u.isActive ? t('admin.block') : t('admin.unblock')}</button>) },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('admin.searchUsers')} aria-label={t('admin.searchUsers')} className="min-h-[48px] rounded-lg border border-road/30 bg-white px-3 text-base" />
        <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label={t('admin.role')} className="min-h-[48px] rounded-lg border border-road/30 bg-white px-3">
          <option value="">{t('admin.allRoles')}</option>{['buyer', 'seller', 'admin'].map((r) => <option key={r} value={r}>{t(`admin.roles.${r}`)}</option>)}
        </select>
      </div>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      {!data ? <p aria-busy="true">{t('common.loading')}</p> : (<><DataList columns={columns} rows={data.items} rowKey={(u) => u._id} empty={t('admin.noUsers')} /><Pager page={page} pages={data.pages} onChange={setPage} /></>)}
    </div>
  );
}
