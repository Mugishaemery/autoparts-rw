// FR10: "Pending > Confirmed > Shipped > Delivered" progress, with the date of each step when known.
import { useTranslation } from 'react-i18next';
import { STEPS, formatDate } from '../utils/orders';

export default function OrderTimeline({ status, history = [] }) {
  const { t } = useTranslation();
  if (status === 'cancelled') return <p className="font-semibold">{t('orders.status.cancelled')}</p>;
  const reached = STEPS.indexOf(status);
  const when = Object.fromEntries(history.map((h) => [h.status, h.at]));

  return (
    <ol className="space-y-3" aria-label={t('orders.progress')}>
      {STEPS.map((s, i) => (
        <li key={s} className="flex items-start gap-3">
          <span aria-hidden="true" className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${i <= reached ? 'bg-ink text-white' : 'bg-road/10 text-road/60'}`}>
            {i <= reached ? '✓' : i + 1}
          </span>
          <div>
            <p className={i <= reached ? 'font-semibold' : 'text-road/60'}>{t(`orders.status.${s}`)}{i === reached && <span className="sr-only"> ({t('orders.current')})</span>}</p>
            {when[s] && <p className="text-sm text-road/70">{formatDate(when[s])}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
