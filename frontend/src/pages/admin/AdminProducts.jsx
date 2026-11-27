// FR12: manage products (search, delete).
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../../api/client';
import { useCategories } from '../../context/CategoriesContext';
import { formatRWF } from '../../utils/format';
import DataList from '../../components/DataList';
import Pager from '../../components/Pager';
import PartImage from '../../components/PartImage';

export default function AdminProducts() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { label } = useCategories();
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { const id = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(id); }, [q]);
  const load = useCallback(() => {
    api.get('/admin/products', { params: { page, limit: 10, ...(dq ? { q: dq } : {}) } }).then((r) => setData(r.data)).catch((e) => setError(errorText(e, lang, t)));
  }, [page, dq, lang, t]);
  useEffect(() => { load(); }, [load]);

  const remove = async (p) => {
    if (!window.confirm(t('seller.deleteConfirm'))) return;
    try { await api.delete(`/admin/products/${p._id}`); load(); } catch (e) { setError(errorText(e, lang, t)); }
  };

  const columns = [
    { key: 'name', label: t('seller.name'), render: (p) => <span className="flex items-center gap-3"><PartImage part={p} className="h-12 w-12 shrink-0 rounded-lg" /><Link to={`/parts/${p._id}`} className="font-semibold">{p.name[lang]}<br /><span className="text-sm font-normal text-road/70">{p.oemNumber}</span></Link></span> },
    { key: 'category', label: t('parts.category'), render: (p) => label(p.category) },
    { key: 'seller', label: t('parts.seller'), render: (p) => `${(p.seller && (p.seller.shopName || p.seller.name)) || '—'} (${p.shop})` },
    { key: 'price', label: t('seller.price'), render: (p) => formatRWF(p.price) },
    { key: 'stock', label: t('seller.stock') },
    { key: 'actions', label: '', render: (p) => <button type="button" onClick={() => remove(p)} className="min-h-[48px] rounded-lg border border-red-300 px-4 font-semibold text-red-800">{t('common.delete')}</button> },
  ];

  return (
    <div className="space-y-4">
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('parts.searchPlaceholder')} aria-label={t('parts.searchPlaceholder')} className="min-h-[48px] w-full rounded-lg border border-road/30 bg-white px-3 text-base" />
      {error && <p role="alert" className="text-red-800">{error}</p>}
      {!data ? <p aria-busy="true">{t('common.loading')}</p> : (<><DataList columns={columns} rows={data.items} rowKey={(p) => p._id} empty={t('parts.noResults')} /><Pager page={page} pages={data.pages} onChange={setPage} /></>)}
    </div>
  );
}
