// Home: hero (AI part intelligence + photo search), stats, shop by make, featured parts, how it works, seller banner.
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { useVehicle } from '../context/VehicleContext';
import { ALLOWED_TYPES, MAX_BYTES, shrinkImage } from '../utils/image';
import { formatRWF } from '../utils/format';
import PartCard from '../components/PartCard';
import PartImage from '../components/PartImage';
import FitBadge from '../components/FitBadge';
import VehicleSelector from '../components/VehicleSelector';
import { Arrow, Camera, Search, Upload } from '../components/Icons';

// Popular searches. The text is also the search word (names exist in both languages).
const POPULAR = [
  { en: 'Brake pads', rw: 'Amapadi ya feri' }, { en: 'Oil filter', rw: "Akayunguruzo k'amavuta" }, { en: 'Battery', rw: 'Batiri' },
  { en: 'Shock absorber', rw: 'Amortiseri' }, { en: 'Spark plugs', rw: 'Bujiyi' },
];

function PhotoSearchCard() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { vehicle } = useVehicle();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [sel, setSel] = useState(0); // which of the Top 3 is shown

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const choose = (f) => {
    setError('');
    if (!f) return;
    if (!ALLOWED_TYPES.includes(f.type)) return setError(t('identify.wrongType'));
    if (f.size > MAX_BYTES) return setError(t('identify.tooBig'));
    setFile(f);
    setResult(null);
    setPreview(URL.createObjectURL(f));
  };
  const reset = () => { setFile(null); setPreview(''); setResult(null); setError(''); setSel(0); };

  // The photo is identified here, on the home page (no redirect)
  const run = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      form.append('image', await shrinkImage(file), 'photo.jpg');
      if (vehicle) form.append('vehicleId', vehicle.vehicleId);
      setResult((await api.post('/ai/identify', form, { timeout: 30000 })).data);
      setSel(0);
    } catch (err) {
      setError(errorText(err, lang, t));
    } finally {
      setBusy(false);
    }
  };

  const corner = 'absolute h-4 w-4 border-brand';
  const m = result && result.matches[sel];
  const nameOf = (x) => (x.name ? x.name[lang] : x.oem);

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between bg-ink px-4 py-2.5 text-white">
        <span className="flex items-center gap-2 text-sm font-semibold"><Camera className="h-4 w-4 text-brand" />{t('home.photoTitle')}</span>
        <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">AI</span>
      </div>

      {!result ? (
        <div className="space-y-3 p-4">
          <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); choose(e.dataTransfer.files[0]); }}
            className="relative flex min-h-[180px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:bg-brand-light">
            <span className={`${corner} left-2 top-2 border-l-2 border-t-2`} /><span className={`${corner} right-2 top-2 border-r-2 border-t-2`} />
            <span className={`${corner} bottom-2 left-2 border-b-2 border-l-2`} /><span className={`${corner} bottom-2 right-2 border-b-2 border-r-2`} />
            {preview ? <img src={preview} alt="" className="max-h-36 rounded-lg object-contain" /> : (
              <>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand shadow"><Upload className="h-5 w-5" /></span>
                <span className="text-sm font-semibold text-ink">{t('home.dropHere')}</span>
                <span className="meta">{t('home.photoTypes')}</span>
              </>
            )}
            <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" onChange={(e) => choose(e.target.files[0])} />
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button type="button" onClick={run} disabled={!file || busy} className="btn-primary w-full font-mono text-xs uppercase tracking-widest">
            <Camera className="h-4 w-4" />{busy ? t('home.analysing') : t('home.searchByPhoto')}
          </button>
        </div>
      ) : (
        <div className="space-y-4 p-4" aria-live="polite">
          <div className="flex gap-4">
            {preview && <img src={preview} alt="" className="h-20 w-20 shrink-0 rounded-lg border border-line object-cover" />}
            <div className="min-w-0 flex-1">
              <p className="meta">{t('home.detected')}</p>
              <p className="truncate text-xl font-bold text-ink">{nameOf(m)}</p>
              <div className="mt-1.5 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-brand" style={{ width: `${Math.min(100, m.confidence)}%` }} /></div>
                <span className="text-sm"><b className="text-brand">{m.confidence}%</b> {t('home.match')}</span>
              </div>
            </div>
          </div>

          {result.lowConfidence && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{t('identify.notSure')}</p>}

          {result.matches.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {result.matches.map((x, i) => i !== sel && (
                <button key={x.oem} type="button" onClick={() => setSel(i)} className="rounded-md border border-line px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-widest text-slate-600 hover:border-brand hover:text-brand">
                  {nameOf(x)} · {Math.round(x.confidence)}%
                </button>
              ))}
            </div>
          )}

          <div>
            <p className="meta mb-2">{t('home.inStockParts')}</p>
            {m.offers.filter((o) => o.stock > 0).length === 0 ? (
              <p className="border-t border-line pt-3 text-sm text-slate-500">{t('home.noStock')} <Link to={`/parts?q=${encodeURIComponent(nameOf(m))}`} className="font-semibold text-brand">{t('home.viewAll')}</Link></p>
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {m.offers.filter((o) => o.stock > 0).map((o) => (
                  <li key={o._id}>
                    <Link to={`/parts/${o._id}`} className="flex items-center gap-3 py-3 hover:bg-slate-50">
                      <PartImage part={o} className="h-12 w-12 shrink-0 rounded-lg border border-line" />
                      <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-ink">{o.name[lang]}</span><span className="meta block">{o.shop}</span><FitBadge fits={o.fits} /></span>
                      <span className="font-mono text-sm font-bold text-ink">{formatRWF(o.price)}</span><Arrow className="h-4 w-4 text-slate-400" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button type="button" onClick={reset} className="btn-outline w-full"><Upload className="h-4 w-4" />{t('home.tryAnother')}</button>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const navigate = useNavigate();
  const { hash } = useLocation();
  const { vehicle } = useVehicle();
  const [q, setQ] = useState('');
  const [summary, setSummary] = useState(null);
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    api.get('/parts/summary').then((r) => setSummary(r.data)).catch(() => {});
    api.get('/parts', { params: { sort: 'rating', limit: 8 } }).then((r) => setFeatured(r.data.items)).catch(() => {});
  }, []);
  useEffect(() => { // "#how" links scroll to the section
    if (hash) { const el = document.getElementById(hash.slice(1)); if (el) el.scrollIntoView({ behavior: 'smooth' }); }
  }, [hash]);

  const search = (e) => { e.preventDefault(); navigate(`/parts?q=${encodeURIComponent(q.trim())}`); };
  const stats = summary ? [
    [summary.totals.parts, t('home.stats.parts')], [summary.totals.makes, t('home.stats.makes')],
    [summary.totals.sellers, t('home.stats.sellers')], [summary.totals.categories, t('home.stats.categories')],
  ] : [['—', t('home.stats.parts')], ['—', t('home.stats.makes')], ['—', t('home.stats.sellers')], ['—', t('home.stats.categories')]];

  return (
    <>
      {/* Hero */}
      <section className="bg-white">
        <div className="wrap grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
          <div className="space-y-6">
            <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-slate-500"><span className="h-2 w-2 rounded-full bg-brand" />{t('home.label')}</p>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl"><span className="text-ink">{t('home.h1a')}</span><br /><span className="text-brand">{t('home.h1b')}</span></h1>
            <p className="max-w-xl text-base text-slate-600">{t('home.heroText')}</p>
            <form onSubmit={search} role="search" className="relative flex max-w-xl">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('parts.searchPlaceholder')} aria-label={t('parts.searchPlaceholder')}
                className="min-h-[52px] w-full rounded-lg border border-slate-300 bg-white pl-12 pr-28 text-base placeholder:text-slate-400" />
              <button type="submit" className="absolute bottom-1.5 right-1.5 top-1.5 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">{t('home.search')}</button>
            </form>
            <div className="flex flex-wrap items-center gap-2">
              <span className="meta mr-1">{t('home.popular')}</span>
              {POPULAR.map((p) => (
                <Link key={p.en} to={`/parts?q=${encodeURIComponent(p[lang])}`} className="inline-flex min-h-[40px] items-center rounded-full border border-slate-300 px-4 text-sm text-slate-700 hover:border-brand hover:text-brand">{p[lang]}</Link>
              ))}
            </div>
          </div>
          <PhotoSearchCard />
        </div>
      </section>

      {/* Compatibility checker (core feature) */}
      <section className="border-y border-line bg-paper">
        <div className="wrap space-y-3 py-10">
          <p className="meta">{t('home.vehicleLabel')}</p>
          <VehicleSelector />
          {vehicle && <Link to="/parts" className="btn-primary w-full">{t('home.seeParts', { vehicle: vehicle.label })}</Link>}
        </div>
      </section>

      {/* Stats bar */}
      <section className="bg-white">
        <div className="wrap grid grid-cols-2 divide-x divide-line py-10 md:grid-cols-4">
          {stats.map(([n, label]) => (
            <div key={label} className="px-4 py-3 text-center md:px-8 md:text-left">
              <p className="text-2xl font-extrabold tracking-tight text-ink">{n}</p>
              <p className="meta mt-1">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Shop by car make */}
      <section className="border-t border-line bg-paper">
        <div className="wrap py-10 md:py-14">
          <p className="meta">01 — {t('home.catalogue')}</p>
          <h2 className="mb-8 mt-2 text-xl font-bold md:text-2xl">{t('home.shopByMake')}</h2>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {(summary ? summary.makes : []).map((m) => (
              <li key={m.make}>
                <Link to={`/parts?make=${encodeURIComponent(m.make)}`} className="card flex h-full min-h-[140px] flex-col justify-between p-5 transition hover:border-brand hover:shadow-lg">
                  <span><span className="block text-base font-bold text-ink">{m.make}</span><span className="meta mt-1 block">{t('home.partsCount', { count: m.parts })}</span></span>
                  <Arrow className="mt-4 h-5 w-5 text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Featured parts */}
      <section className="bg-white">
        <div className="wrap py-10 md:py-14">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div><p className="meta">02 — {t('home.featured')}</p><h2 className="mt-2 text-xl font-bold md:text-2xl">{t('home.featuredTitle')}</h2></div>
            <Link to="/parts" className="hidden font-semibold text-brand hover:text-brand-dark md:inline">{t('home.viewAll')} →</Link>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">{featured.map((p) => <PartCard key={p._id} part={p} />)}</div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-t border-line bg-paper">
        <div className="wrap py-10 md:py-14">
          <p className="meta">03 — {t('home.how')}</p>
          <h2 className="mb-8 mt-2 text-xl font-bold md:text-2xl">{t('home.howTitle')}</h2>
          <ol className="grid gap-5 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <li key={n} className="card relative overflow-hidden p-6">
                <span aria-hidden="true" className="absolute right-4 top-2 select-none font-mono text-5xl font-extrabold text-slate-100">0{n}</span>
                <p className="relative mt-8 text-base font-bold text-ink">{t(`home.step${n}`)}</p>
                <p className="relative mt-1 text-slate-600">{t(`home.step${n}Text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Seller banner */}
      <section className="bg-ink">
        <div className="wrap flex flex-col items-start justify-between gap-6 py-10 md:flex-row md:items-center">
          <div><h2 className="text-xl font-bold text-white">{t('home.sellerTitle')}</h2><p className="mt-2 max-w-xl text-slate-300">{t('home.sellerText')}</p></div>
          <Link to="/register?role=seller" className="btn-primary shrink-0 px-8">{t('home.becomeSeller')}</Link>
        </div>
      </section>
    </>
  );
}
