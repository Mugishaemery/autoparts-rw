// FR11: add / edit a part (names in both languages, price in RWF, photos, compatible vehicles).
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../../api/client';
import { useCategories } from '../../context/CategoriesContext';
import ImageUploader from '../../components/ImageUploader';
import VehiclePicker from '../../components/VehiclePicker';

const input = 'min-h-[48px] w-full rounded-lg border border-road/30 bg-white px-3 text-base';
const EMPTY = { nameEn: '', nameRw: '', descEn: '', descRw: '', category: '', oemNumber: '', price: '', stock: '', shop: '', images: [], vehicleIds: [] };

export default function PartForm() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const navigate = useNavigate();
  const { meta } = useCategories();
  const [f, setF] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    if (!id) return;
    api.get(`/seller/parts/${id}`).then(({ data: { part: p } }) => setF({
      nameEn: p.name.en, nameRw: p.name.rw, descEn: (p.description && p.description.en) || '', descRw: (p.description && p.description.rw) || '',
      category: p.category, oemNumber: p.oemNumber, price: String(p.price), stock: String(p.stock), shop: p.shop,
      images: (p.images || []).map(String), vehicleIds: p.vehicleIds,
    })).catch((e) => setError(errorText(e, lang, t)));
  }, [id, lang, t]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const body = {
      name: { en: f.nameEn, rw: f.nameRw }, description: { en: f.descEn, rw: f.descRw }, category: f.category,
      oemNumber: f.oemNumber, price: f.price === '' ? null : Number(f.price), stock: f.stock === '' ? null : Number(f.stock),
      shop: f.shop, images: f.images, vehicleIds: f.vehicleIds,
    };
    try {
      if (id) await api.put(`/seller/parts/${id}`, body); else await api.post('/seller/parts', body);
      navigate('/seller/parts');
    } catch (err) {
      const fields = err.response && err.response.data && err.response.data.fields;
      setError(fields ? t('seller.fieldErrors', { fields: fields.map((x) => t(`seller.fields.${x}`)).join(', ') }) : errorText(err, lang, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-4" noValidate>
      <h2 className="text-xl font-bold">{id ? t('seller.editPart') : t('seller.addPart')}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <label><span className="mb-1 block font-medium">{t('seller.form.nameEn')}</span><input className={input} value={f.nameEn} onChange={(e) => set('nameEn', e.target.value)} maxLength={120} /></label>
        <label><span className="mb-1 block font-medium">{t('seller.form.nameRw')}</span><input className={input} value={f.nameRw} onChange={(e) => set('nameRw', e.target.value)} maxLength={120} /></label>
        <label><span className="mb-1 block font-medium">{t('seller.form.descEn')}</span><textarea rows={3} className="w-full rounded-lg border border-road/30 bg-white p-3 text-base" value={f.descEn} onChange={(e) => set('descEn', e.target.value)} maxLength={500} /></label>
        <label><span className="mb-1 block font-medium">{t('seller.form.descRw')}</span><textarea rows={3} className="w-full rounded-lg border border-road/30 bg-white p-3 text-base" value={f.descRw} onChange={(e) => set('descRw', e.target.value)} maxLength={500} /></label>
        <label><span className="mb-1 block font-medium">{t('parts.category')}</span>
          <select className={input} value={f.category} onChange={(e) => set('category', e.target.value)}>
            <option value="">—</option>{meta.categories.map((c) => <option key={c.key} value={c.key}>{c.name[lang]}</option>)}
          </select></label>
        <label><span className="mb-1 block font-medium">{t('parts.shop')}</span>
          <select className={input} value={f.shop} onChange={(e) => set('shop', e.target.value)}>
            <option value="">—</option>{meta.shops.map((s) => <option key={s}>{s}</option>)}
          </select></label>
        <label><span className="mb-1 block font-medium">{t('parts.oem')}</span><input className={input} value={f.oemNumber} onChange={(e) => set('oemNumber', e.target.value)} maxLength={40} /></label>
        <label><span className="mb-1 block font-medium">{t('seller.form.price')}</span><input type="number" inputMode="numeric" min="1" className={input} value={f.price} onChange={(e) => set('price', e.target.value)} /></label>
        <label><span className="mb-1 block font-medium">{t('seller.stock')}</span><input type="number" inputMode="numeric" min="0" className={input} value={f.stock} onChange={(e) => set('stock', e.target.value)} /></label>
      </div>

      <div><p className="mb-1 font-medium">{t('seller.form.photos')}</p><ImageUploader ids={f.images} onChange={(ids) => set('images', ids)} /></div>
      <div><p className="mb-1 font-medium">{t('parts.compatibleVehicles')}</p><VehiclePicker selected={f.vehicleIds} onChange={(ids) => set('vehicleIds', ids)} /></div>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-900">{error}</p>}
      <button type="submit" disabled={busy} className="min-h-[56px] w-full rounded-lg bg-brand hover:bg-brand-dark text-lg font-bold text-white disabled:opacity-60">{busy ? t('common.loading') : t('seller.form.save')}</button>
    </form>
  );
}
