// Seller photo upload: jpg / png / webp, max 5 MB. The phone shrinks each photo first, then the server checks it again.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { ALLOWED_TYPES, MAX_BYTES, shrinkImage } from '../utils/image';
import { imageUrl } from '../utils/imageUrl';

export default function ImageUploader({ ids, onChange, max = 5 }) {
  const { t, i18n } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = async (e) => {
    const files = [...e.target.files].slice(0, max - ids.length);
    e.target.value = ''; // allows choosing the same file again
    setError('');
    setBusy(true);
    const added = [];
    try {
      for (const f of files) {
        if (!ALLOWED_TYPES.includes(f.type)) throw Object.assign(new Error('type'), { local: t('identify.wrongType') });
        if (f.size > MAX_BYTES) throw Object.assign(new Error('size'), { local: t('identify.tooBig') });
        const small = await shrinkImage(f, 1200, 0.85);
        const form = new FormData();
        form.append('image', small, 'photo.jpg');
        added.push((await api.post('/seller/uploads', form, { timeout: 30000 })).data.id);
      }
    } catch (err) {
      setError(err.local || errorText(err, i18n.language, t));
    } finally {
      if (added.length) onChange([...ids, ...added]);
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <ul className="flex flex-wrap gap-3">
        {ids.map((id) => (
          <li key={id} className="relative">
            <img src={imageUrl(id)} alt="" className="h-24 w-24 rounded-lg border border-line object-cover" loading="lazy" />
            <button type="button" onClick={() => onChange(ids.filter((x) => x !== id))} aria-label={t('seller.form.removePhoto')}
              className="absolute -right-2 -top-2 min-h-[32px] min-w-[32px] rounded-full bg-red-700 text-white">✕</button>
          </li>
        ))}
      </ul>
      {ids.length < max && (
        <label className="inline-flex min-h-[48px] cursor-pointer items-center rounded-lg border border-road/30 bg-white px-4 font-semibold">
          {busy ? t('seller.form.uploading') : t('seller.form.addPhoto')}
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={pick} disabled={busy} />
        </label>
      )}
      {error && <p role="alert" className="text-red-800">{error}</p>}
    </div>
  );
}
