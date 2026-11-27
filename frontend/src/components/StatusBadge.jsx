// Order status as a coloured label. The text is always shown, so it never depends on colour only.
import { useTranslation } from 'react-i18next';

const COLORS = {
  pending: 'bg-amber-100 text-amber-800', confirmed: 'bg-blue-100 text-blue-900', shipped: 'bg-indigo-100 text-indigo-900',
  delivered: 'bg-green-100 text-green-900', cancelled: 'bg-road/10 text-road',
};

export default function StatusBadge({ status }) {
  const { t } = useTranslation();
  return <span className={`inline-block rounded-full px-3 py-1 text-sm font-bold ${COLORS[status] || COLORS.pending}`}>{t(`orders.status.${status}`)}</span>;
}
