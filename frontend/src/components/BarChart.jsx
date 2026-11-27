// Simple bar chart drawn with SVG (no chart library = small download, works on slow 3G).
import { useTranslation } from 'react-i18next';
import { formatRWF } from '../utils/format';

export default function BarChart({ data, label }) {
  const { t } = useTranslation();
  const max = Math.max(1, ...data.map((d) => d.total));
  const total = data.reduce((n, d) => n + d.total, 0);
  const W = 600, H = 150, gap = 3;
  const bw = W / data.length - gap;
  const short = (d) => d.slice(5); // MM-DD

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H + 22}`} role="img" aria-label={`${label}: ${formatRWF(total)}`} className="h-auto w-full">
        {data.map((d, i) => {
          const h = Math.round((d.total / max) * H);
          return (
            <rect key={d.date} x={i * (bw + gap)} y={H - h} width={bw} height={Math.max(h, d.total > 0 ? 2 : 0)} rx="2" fill="#1f2a37">
              <title>{`${d.date}: ${formatRWF(d.total)}`}</title>
            </rect>
          );
        })}
        <line x1="0" y1={H} x2={W} y2={H} stroke="#2d3b4e" strokeOpacity="0.3" />
        <text x="0" y={H + 16} fontSize="12" fill="#2d3b4e">{short(data[0].date)}</text>
        <text x={W} y={H + 16} fontSize="12" textAnchor="end" fill="#2d3b4e">{short(data[data.length - 1].date)}</text>
      </svg>
      <figcaption className="text-sm text-road/70">{label} · {t('seller.total30', { amount: formatRWF(total) })}</figcaption>
    </figure>
  );
}
