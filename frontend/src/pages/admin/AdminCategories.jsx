// FR12 + NFR6: the admin adds new categories without changing any code.
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../../api/client';
import { useCategories } from '../../context/CategoriesContext';
import DataList from '../../components/DataList';

const input = 'min-h-[48px] w-full rounded-lg border border-road/30 bg-white px-3 text-base';

export default function AdminCategories() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { reload } = useCategories();
  const [items, setItems] = useState(null);
  const [form, setForm] = useState({ key: '', en: '', rw: '' });
  const [error, setError] = useState('');

  const load = useCallback(() => { api.get('/admin/categories').then((r) => setItems(r.data.items)).catch((e) => setError(errorText(e, lang, t))); }, [lang, t]);
  useEffect(() => { load(); }, [load]);

  const run = async (fn) => { setError(''); try { await fn(); load(); reload(); } catch (e) { setError(errorText(e, lang, t)); } };
  const add = (e) => { e.preventDefault(); run(async () => { await api.post('/admin/categories', { key: form.key, name: { en: form.en, rw: form.rw } }); setForm({ key: '', en: '', rw: '' }); }); };

  const columns = [
    { key: 'key', label: t('admin.catKey'), render: (c) => <b>{c.key}</b> },
    { key: 'name', label: t('seller.name'), render: (c) => `${c.name.en} / ${c.name.rw}` },
    { key: 'parts', label: t('admin.stats.parts') },
    { key: 'state', label: t('orders.statusLabel'), render: (c) => (c.isActive ? t('admin.active') : t('admin.hidden')) },
    { key: 'actions', label: '', render: (c) => (
      <span className="flex gap-2">
        <button type="button" onClick={() => run(() => api.patch(`/admin/categories/${encodeURIComponent(c.key)}`, { isActive: !c.isActive }))} className="min-h-[48px] rounded-lg border border-road/30 px-4 font-semibold">{c.isActive ? t('admin.hide') : t('admin.show')}</button>
        {c.parts === 0 && <button type="button" onClick={() => window.confirm(t('seller.deleteConfirm')) && run(() => api.delete(`/admin/categories/${encodeURIComponent(c.key)}`))} className="min-h-[48px] rounded-lg border border-red-300 px-4 font-semibold text-red-800">{t('common.delete')}</button>}
      </span>) },
  ];

  return (
    <div className="space-y-5">
      <form onSubmit={add} className="grid gap-3 rounded-lg border border-line bg-white p-4 md:grid-cols-4" noValidate>
        <label><span className="mb-1 block text-sm font-medium">{t('admin.catKey')}</span><input className={input} value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} maxLength={30} placeholder="Tyres" /></label>
        <label><span className="mb-1 block text-sm font-medium">{t('seller.form.nameEn')}</span><input className={input} value={form.en} onChange={(e) => setForm({ ...form, en: e.target.value })} maxLength={60} /></label>
        <label><span className="mb-1 block text-sm font-medium">{t('seller.form.nameRw')}</span><input className={input} value={form.rw} onChange={(e) => setForm({ ...form, rw: e.target.value })} maxLength={60} /></label>
        <button type="submit" className="min-h-[48px] self-end rounded-lg bg-brand hover:bg-brand-dark px-4 font-semibold text-white">{t('admin.addCategory')}</button>
      </form>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      {!items ? <p aria-busy="true">{t('common.loading')}</p> : <DataList columns={columns} rows={items} rowKey={(c) => c.key} empty="—" />}
    </div>
  );
}
