import { useTranslation } from 'react-i18next';

const COLORS = { pending: 'bg-amber-100 text-amber-800', approved: 'bg-blue-100 text-blue-800', paid: 'bg-green-100 text-green-800', rejected: 'bg-red-100 text-red-800' };

export default function WithdrawalBadge({ status }) {
  const { t } = useTranslation();
  return <span className={`inline-block rounded-full px-2.5 py-1 font-mono text-[11px] uppercase tracking-widest ${COLORS[status] || COLORS.pending}`}>{t(`seller.wd.${status}`)}</span>;
}
