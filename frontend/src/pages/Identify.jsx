// FR4: take or choose a photo -> part name, OEM, Top 3 matches, confidence %.
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { useVehicle } from '../context/VehicleContext';
import { formatRWF } from '../utils/format';
import { ALLOWED_TYPES, MAX_BYTES, shrinkImage } from '../utils/image';
import FitBadge from '../components/FitBadge';

export default function Identify() {
  const { t, i18n } = useTranslation();
  const { vehicle } = useVehicle();
  const lang = i18n.language;
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Free the preview memory when the photo changes
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const choose = (f) => {
    setResult(null);
    setError('');
    if (!f) return;
    // Check on the phone first (the server checks again)
    if (!ALLOWED_TYPES.includes(f.type)) return setError(t('identify.wrongType'));
    if (f.size > MAX_BYTES) return setError(t('identify.tooBig'));
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };
  const pick = (e) => choose(e.target.files && e.target.files[0]);

  // A photo chosen on the home page arrives here
  const { state } = useLocation();
  useEffect(() => { if (state && state.file) choose(state.file); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const small = await shrinkImage(file);
      const form = new FormData();
      form.append('image', small, 'photo.jpg');
      if (vehicle) form.append('vehicleId', vehicle.vehicleId);
      const res = await api.post('/ai/identify', form, { timeout: 30000 });
      setResult(res.data);
    } catch (err) {
      setError(errorText(err, lang, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
      <h1 className="text-2xl font-bold">{t('identify.title')}</h1>
      <p className="text-road/80">{t('identify.tips')}</p>

      {/* "capture" opens the camera on phones; on a computer it opens the file picker */}
      <label className="flex items-center justify-center min-h-[56px] rounded-lg bg-brand hover:bg-brand-dark text-white font-bold cursor-pointer px-4 text-center">
        {file ? t('identify.chooseAnother') : t('identify.takePhoto')}
        <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" onChange={pick} />
      </label>

      {preview && <img src={preview} alt="" className="w-full max-h-72 object-contain rounded-lg bg-white border border-line" />}

      {error && <p role="alert" className="rounded-lg bg-red-50 border border-red-200 text-red-800 p-3">{error}</p>}

      <button type="button" onClick={submit} disabled={!file || busy}
        className="w-full min-h-[48px] rounded-lg bg-ink text-white font-semibold disabled:opacity-50">
        {busy ? t('common.loading') : t('identify.analyze')}
      </button>

      {result && (
        <section className="space-y-4" aria-live="polite">
          {result.lowConfidence && (
            <p className="rounded-lg bg-brand/15 border border-brand/40 p-3">
              {t('identify.notSure')} <Link to="/parts" className="font-semibold underline">{t('parts.title')}</Link>
            </p>
          )}
          {result.matches.map((m, i) => (
            <article key={m.oem} className={`rounded-lg border p-4 bg-white ${i === 0 ? 'border-brand border-2' : 'border-line'}`}>
              <p className="text-sm font-semibold text-road/70">{i === 0 ? t('identify.bestMatch') : `#${m.rank}`}</p>
              <h2 className="text-lg font-bold">{m.name ? m.name[lang] : m.oem}</h2>
              <p className="text-sm text-road/70">{t('parts.oem')}: {m.oem}</p>

              <div className="mt-2">
                <div className="flex justify-between text-sm font-semibold">
                  <span>{t('identify.confidence')}</span><span>{m.confidence}%</span>
                </div>
                <div className="h-2 rounded bg-road/10 overflow-hidden" role="presentation">
                  <div className="h-2 bg-ink" style={{ width: `${Math.min(100, m.confidence)}%` }} />
                </div>
              </div>

              {m.part ? (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span className="font-bold">{formatRWF(m.part.price)}</span>
                  <FitBadge fits={m.part.fits} />
                  <span className={m.part.stock === 0 ? 'text-red-800 font-semibold' : 'text-road/70'}>
                    {m.part.stock === 0 ? t('parts.outOfStock') : t('parts.inStockCount', { count: m.part.stock })}
                  </span>
                  <Link to={`/parts/${m.part._id}`} className="inline-flex items-center min-h-[48px] px-4 rounded-lg border border-road/30 font-semibold">
                    {t('identify.viewPart')}
                  </Link>
                </div>
              ) : (
                <p className="mt-3 text-road/70">{t('identify.notInShop')}</p>
              )}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
