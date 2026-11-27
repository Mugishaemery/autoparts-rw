import { useTranslation } from 'react-i18next';

export default function Pager({ page, pages, onChange }) {
  const { t } = useTranslation();
  if (!pages || pages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-2">
      <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} className="min-h-[48px] rounded-lg border border-road/30 bg-white px-5 font-semibold disabled:opacity-40">{t('parts.prev')}</button>
      <span>{page} / {pages}</span>
      <button type="button" disabled={page >= pages} onClick={() => onChange(page + 1)} className="min-h-[48px] rounded-lg border border-road/30 bg-white px-5 font-semibold disabled:opacity-40">{t('parts.next')}</button>
    </div>
  );
}
