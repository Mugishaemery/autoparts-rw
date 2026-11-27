// FITS / DOES NOT FIT badge. Uses an icon AND text, so it does not depend on colour only.
import { useTranslation } from 'react-i18next';

export default function FitBadge({ fits }) {
  const { t } = useTranslation();
  if (fits === null || fits === undefined) return null; // no vehicle selected
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ${fits ? 'bg-green-100 text-green-900' : 'bg-red-100 text-red-900'}`}>
      <span aria-hidden="true">{fits ? '✓' : '✗'}</span>
      {fits ? t('parts.fits') : t('parts.doesNotFit')}
    </span>
  );
}
