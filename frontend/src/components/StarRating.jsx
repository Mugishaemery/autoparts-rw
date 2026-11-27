// Read-only stars ("★★★★☆") or, with onChange, 5 big buttons to choose a rating.
import { useTranslation } from 'react-i18next';

export default function StarRating({ value = 0, onChange }) {
  const { t } = useTranslation();
  if (!onChange) {
    const full = Math.round(value);
    return <span aria-label={t('reviews.stars', { count: value })} className="tracking-wider text-yellow-500">{'★'.repeat(full)}{'☆'.repeat(5 - full)}</span>;
  }
  return (
    <div role="radiogroup" aria-label={t('reviews.yourRating')} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={t('reviews.stars', { count: n })}
          onClick={() => onChange(n)} className="min-h-[48px] min-w-[48px] text-3xl text-yellow-500">
          {n <= value ? '★' : '☆'}
        </button>
      ))}
    </div>
  );
}
