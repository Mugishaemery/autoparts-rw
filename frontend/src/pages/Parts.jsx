// FR6 + FR7: Compatibility Checker + Search & Filter. Mobile-first: 1 column -> 2 (md) -> 4 (lg).
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import { useVehicle } from '../context/VehicleContext';
import { useCategories } from '../context/CategoriesContext';
import VehicleSelector from '../components/VehicleSelector';
import PartCard from '../components/PartCard';

const field = 'w-full min-h-[48px] px-3 rounded-lg border border-road/30 bg-white text-base';
const START = { q: '', category: '', shop: '', minPrice: '', maxPrice: '', inStock: false, sort: 'newest', onlyCompatible: true };

export default function Parts() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { vehicle } = useVehicle();
  const { meta } = useCategories();
  const [params] = useSearchParams(); // the home page links here with ?q= ?category= ?shop=
  const [filters, setFilters] = useState({ ...START, q: params.get('q') || '', category: params.get('category') || '', shop: params.get('shop') || '', make: params.get('make') || '' });
  const [debouncedQ, setDebouncedQ] = useState(params.get('q') || '');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [showFilters, setShowFilters] = useState(false); // mobile only

  const update = (key, value) => { setFilters((f) => ({ ...f, [key]: value })); setPage(1); };

  // Wait 300 ms after typing before searching (fewer requests, good for slow 3G)
  useEffect(() => {
    const id = setTimeout(() => { setDebouncedQ(filters.q); setPage(1); }, 300);
    return () => clearTimeout(id);
  }, [filters.q]);

  const vehicleId = vehicle && vehicle.vehicleId;

  const load = useCallback((signal) => {
    setLoading(true);
    setError(false);
    const params = { page, limit: 12, sort: filters.sort };
    if (debouncedQ) params.q = debouncedQ;
    if (filters.category) params.category = filters.category;
    if (filters.shop) params.shop = filters.shop;
    if (filters.make) params.make = filters.make;
    if (filters.minPrice) params.minPrice = filters.minPrice;
    if (filters.maxPrice) params.maxPrice = filters.maxPrice;
    if (filters.inStock) params.inStock = 'true';
    if (vehicleId) { params.vehicleId = vehicleId; params.onlyCompatible = String(filters.onlyCompatible); }

    api.get('/parts', { params, signal })
      .then((r) => setData(r.data))
      .catch((e) => { if (e.code !== 'ERR_CANCELED') setError(true); })
      .finally(() => setLoading(false));
  }, [page, debouncedQ, filters, vehicleId]);

  useEffect(() => {
    const ctrl = new AbortController(); // cancel the old request when filters change
    load(ctrl.signal);
    return () => ctrl.abort();
  }, [load, retry]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-5">
      <h1 className="text-2xl font-bold">{t('parts.title')}</h1>

      <VehicleSelector />

      <input type="search" className={field} placeholder={t('parts.searchPlaceholder')} aria-label={t('parts.searchPlaceholder')}
        value={filters.q} onChange={(e) => update('q', e.target.value)} />

      <button type="button" className="md:hidden w-full min-h-[48px] rounded-lg border border-road/30 bg-white font-semibold"
        onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
        {t('parts.filters')}
      </button>

      <div className={`${showFilters ? 'grid' : 'hidden'} md:grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3`}>
        <select className={field} value={filters.category} onChange={(e) => update('category', e.target.value)} aria-label={t('parts.category')}>
          <option value="">{t('parts.category')}</option>
          {meta.categories.map((c) => <option key={c.key} value={c.key}>{c.name[lang]}</option>)}
        </select>
        <select className={field} value={filters.shop} onChange={(e) => update('shop', e.target.value)} aria-label={t('parts.shop')}>
          <option value="">{t('parts.shop')}</option>
          {meta.shops.map((s) => <option key={s}>{s}</option>)}
        </select>
        <input type="number" inputMode="numeric" min="0" className={field} placeholder={`${t('parts.minPrice')} (RWF)`}
          value={filters.minPrice} onChange={(e) => update('minPrice', e.target.value)} />
        <input type="number" inputMode="numeric" min="0" className={field} placeholder={`${t('parts.maxPrice')} (RWF)`}
          value={filters.maxPrice} onChange={(e) => update('maxPrice', e.target.value)} />
        <select className={field} value={filters.sort} onChange={(e) => update('sort', e.target.value)} aria-label={t('parts.sort')}>
          {['newest', 'priceAsc', 'priceDesc', 'rating'].map((s) => <option key={s} value={s}>{t(`parts.sorts.${s}`)}</option>)}
        </select>
        <div className="flex flex-col justify-center gap-1">
          <label className="flex items-center gap-2 min-h-[24px]">
            <input type="checkbox" className="w-5 h-5" checked={filters.inStock} onChange={(e) => update('inStock', e.target.checked)} />
            {t('parts.inStockOnly')}
          </label>
          {vehicle && (
            <label className="flex items-center gap-2 min-h-[24px]">
              <input type="checkbox" className="w-5 h-5" checked={filters.onlyCompatible} onChange={(e) => update('onlyCompatible', e.target.checked)} />
              {t('parts.onlyCompatible')}
            </label>
          )}
        </div>
      </div>

      {filters.make && (
        <button type="button" onClick={() => update('make', '')} className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-brand bg-brand-light px-4 font-semibold text-brand">{filters.make} <span aria-hidden="true">✕</span><span className="sr-only">{t('common.clear')}</span></button>
      )}

      {/* Results */}
      {error ? (
        <div role="alert" className="rounded-lg bg-red-50 border border-red-200 text-red-900 p-4 text-center">
          <p>{t('parts.loadError')}</p>
          <button type="button" onClick={() => setRetry((n) => n + 1)} className="mt-3 min-h-[48px] px-6 rounded-lg bg-brand hover:bg-brand-dark text-white font-semibold">{t('parts.retry')}</button>
        </div>
      ) : loading && !data ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true">
          {[...Array(8)].map((_, i) => <div key={i} className="h-64 rounded-lg bg-road/10 animate-pulse" />)}
        </div>
      ) : data && data.items.length === 0 ? (
        <p className="text-center py-10 text-road/70">{t('parts.noResults')}</p>
      ) : (
        <>
          <p className="text-sm text-road/70" aria-live="polite">{t('parts.resultCount', { count: data.total })}</p>
          <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 ${loading ? 'opacity-60' : ''}`}>
            {data.items.map((p) => <PartCard key={p._id} part={p} />)}
          </div>
          {data.pages > 1 && (
            <div className="flex items-center justify-between gap-3 pt-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}
                className="min-h-[48px] px-5 rounded-lg border border-road/30 bg-white font-semibold disabled:opacity-40">{t('parts.prev')}</button>
              <span>{page} / {data.pages}</span>
              <button type="button" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}
                className="min-h-[48px] px-5 rounded-lg border border-road/30 bg-white font-semibold disabled:opacity-40">{t('parts.next')}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
