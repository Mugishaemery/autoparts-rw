// FR11: my parts: add, edit, delete, manage stock.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../../api/client';
import { useCategories } from '../../context/CategoriesContext';
import { formatRWF } from '../../utils/format';
import DataList from '../../components/DataList';
import Pager from '../../components/Pager';
import PartImage from '../../components/PartImage';
import { Pencil, Trash } from '../../components/Icons';

function StockEditor({ part, onSaved }) {
  const { t } = useTranslation();
  const [v, setV] = useState(String(part.stock));
  const [busy, setBusy] = useState(false);
  const n = Number(v);
  const valid = v !== '' && Number.isInteger(n) && n >= 0;
  const save = async () => { setBusy(true); try { await api.patch(`/seller/parts/${part._id}/stock`, { stock: n }); onSaved(); } finally { setBusy(false); } };
  return (
    <span className="inline-flex items-center gap-2">
      <input type="number" min="0" inputMode="numeric" value={v} onChange={(e) => setV(e.target.value)} aria-label={t('seller.stock')} className="min-h-[48px] w-24 rounded-lg border border-road/30 px-2 text-base" />
      {valid && n !== part.stock && <button type="button" disabled={busy} onClick={save} className="min-h-[48px] rounded-lg bg-brand hover:bg-brand-dark px-3 font-semibold text-white">{t('common.save')}</button>}
    </span>
  );
}

export default function SellerParts() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { label } = useCategories();
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.get('/seller/parts', { params: { page, limit: 10 } }).then((r) => setData(r.data)).catch((e) => setError(errorText(e, lang, t)));
  }, [page, lang, t]);
  useEffect(() => { load(); }, [load]);

  const remove = async (p) => {
    if (!window.confirm(t('seller.deleteConfirm'))) return;
    try { await api.delete(`/seller/parts/${p._id}`); load(); } catch (e) { setError(errorText(e, lang, t)); }
  };

  const columns = [
    { key: 'name', label: t('seller.name'), render: (p) => <span className="flex items-center gap-3"><PartImage part={p} className="h-12 w-12 shrink-0 rounded-lg" /><span className="font-semibold">{p.name[lang]}<br /><span className="text-sm font-normal text-road/70">{p.oemNumber}</span></span></span> },
    { key: 'category', label: t('parts.category'), render: (p) => label(p.category) },
    { key: 'shop', label: t('parts.shop') },
    { key: 'price', label: t('seller.price'), align: 'right', render: (p) => <b className="text-ink">{formatRWF(p.price)}</b> },
    { key: 'stock', label: t('seller.stock'), render: (p) => <StockEditor key={`${p._id}-${p.stock}`} part={p} onSaved={load} /> },
    { key: 'actions', label: '', align: 'right', render: (p) => (
      <span className="inline-flex gap-1">
        <Link to={`/seller/parts/${p._id}/edit`} aria-label={t('common.edit')} title={t('common.edit')} className="inline-flex h-12 w-12 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-brand"><Pencil className="h-5 w-5" /></Link>
        <button type="button" onClick={() => remove(p)} aria-label={t('common.delete')} title={t('common.delete')} className="inline-flex h-12 w-12 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash className="h-5 w-5" /></button>
      </span>
    ) },
  ];

  return (
    <div className="space-y-4">
      {error && <p role="alert" className="text-red-800">{error}</p>}
      {!data ? <p aria-busy="true">{t('common.loading')}</p> : (
        <>
          <DataList columns={columns} rows={data.items} rowKey={(p) => p._id} empty={t('seller.noParts')} />
          <Pager page={page} pages={data.pages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
