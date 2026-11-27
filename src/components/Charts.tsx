// src/components/Charts.tsx
import { useTranslation } from 'react-i18next';
import { BOARD_STATUSES, type BoardStatus, type StatusCounts, type WeekBucket } from '../domain/board';
import type { GrowthPoint } from '../domain/growth';
import { ON_TRACK_BAND } from '../domain/growth';
import { STATUS_COLORS } from './statusColors';


/** Donut of task counts by status, with a text legend for screen readers and small screens. */
export function StatusDonut({ counts }: { counts: StatusCounts }) {
  const { t } = useTranslation();
  const total = BOARD_STATUSES.reduce((n, s) => n + counts[s], 0);
  const R = 52;
  const C = 2 * Math.PI * R;
  // Start offset of each arc, computed once instead of mutating during render.
  const starts = BOARD_STATUSES.map((_, i) => BOARD_STATUSES.slice(0, i).reduce((n, s) => n + (total > 0 ? (counts[s] / total) * C : 0), 0));
  const summary = BOARD_STATUSES.map((s) => `${t(`board.status.${s}`)} ${counts[s]}`).join(', ');

  return (
    <figure className="flex items-center gap-4" data-testid="status-donut">
      <svg viewBox="0 0 140 140" className="h-32 w-32 shrink-0" role="img" aria-label={`${t('board.chartStatus')}: ${summary}`}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="18" />
        {total > 0 &&
          BOARD_STATUSES.map((s, i) => {
            const len = (counts[s] / total) * C;
            return (
              <circle
                key={s}
                cx="70"
                cy="70"
                r={R}
                fill="none"
                stroke={STATUS_COLORS[s]}
                strokeWidth="18"
                strokeDasharray={`${len} ${C - len}`}
                strokeDashoffset={-starts[i]}
                transform="rotate(-90 70 70)"
              />
            );
          })}
        <text x="70" y="68" textAnchor="middle" fontSize="26" fontWeight="700" fill="currentColor">
          {total}
        </text>
        <text x="70" y="88" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.6">
          {t('board.total', { count: total }).replace(String(total), '').trim()}
        </text>
      </svg>
      <figcaption>
        <p className="mb-1 text-sm font-semibold">{t('board.chartStatus')}</p>
        <ul className="space-y-1 text-sm">
          {BOARD_STATUSES.map((s) => (
            <li key={s} className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: STATUS_COLORS[s] }} />
              <span>{t(`board.status.${s}`)}</span>
              <span className="ms-auto tabular-nums font-medium" data-testid={`count-${s}`}>
                {counts[s]}
              </span>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

/** Stacked bars of task statuses per week. */
export function WeeklyBars({ buckets }: { buckets: readonly WeekBucket[] }) {
  const { t, i18n } = useTranslation();
  const fmt = new Intl.DateTimeFormat(i18n.resolvedLanguage ?? 'en', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const max = Math.max(1, ...buckets.map((b) => BOARD_STATUSES.reduce((n, s) => n + b[s], 0)));
  const W = 320;
  const H = 150;
  const top = 10;
  const base = 120;
  const bw = W / buckets.length;
  const order: BoardStatus[] = ['done', 'todo', 'missed', 'cancelled'];

  return (
    <figure data-testid="weekly-bars">
      <figcaption className="mb-1 text-sm font-semibold">{t('board.chartWeeks')}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('board.chartWeeks')}>
        <line x1="0" x2={W} y1={base} y2={base} stroke="currentColor" strokeOpacity="0.2" />
        {buckets.map((b, i) => {
          let y = base;
          const x = i * bw + bw * 0.2;
          const label = fmt.format(new Date(`${b.weekKey}T00:00:00Z`));
          return (
            <g key={b.weekKey}>
              {order.map((s) => {
                const h = (b[s] / max) * (base - top);
                y -= h;
                return h > 0 ? <rect key={s} x={x} y={y} width={bw * 0.6} height={h} rx="2" fill={STATUS_COLORS[s]} /> : null;
              })}
              <text x={x + bw * 0.3} y={base + 16} textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.7">
                {label}
              </text>
              <text x={x + bw * 0.3} y={y - 4} textAnchor="middle" fontSize="10" fill="currentColor">
                {order.reduce((n, s) => n + b[s], 0) || ''}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/** Target line with an on-track band and the person's actual position in the level. */
export function GrowthChart({ series, color }: { series: readonly GrowthPoint[]; color: string }) {
  const { t } = useTranslation();
  const W = 320;
  const H = 170;
  const L = 30;
  const R = 10;
  const T = 10;
  const B = 140;
  const n = Math.max(series.length, 2);
  const x = (day: number) => L + ((day - 1) / (n - 1)) * (W - L - R);
  const y = (pct: number) => B - (pct / 100) * (B - T);
  const expected = series.map((p) => `${x(p.day)},${y(p.expected)}`).join(' ');
  const bandTop = series.map((p) => `${x(p.day)},${y(Math.min(100, p.expected + ON_TRACK_BAND))}`);
  const bandBottom = series.map((p) => `${x(p.day)},${y(Math.max(0, p.expected - ON_TRACK_BAND))}`).reverse();
  const actual = series.filter((p) => p.actual !== null);
  const actualPath = actual.map((p) => `${x(p.day)},${y(p.actual!)}`).join(' ');

  return (
    <figure data-testid="growth-chart">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('growth.title')}>
        {[0, 50, 100].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity="0.1" />
            <text x={L - 6} y={y(v) + 3} textAnchor="end" fontSize="9" fill="currentColor" opacity="0.6">
              {v}
            </text>
          </g>
        ))}
        <polygon points={[...bandTop, ...bandBottom].join(' ')} fill="#2563eb" fillOpacity="0.08" />
        <polyline points={expected} fill="none" stroke="#2563eb" strokeWidth="1.5" strokeDasharray="4 4" />
        {actual.length > 1 && <polyline points={actualPath} fill="none" stroke={color} strokeWidth="2.5" />}
        {actual.map((p) => (
          <circle key={p.day} cx={x(p.day)} cy={y(p.actual!)} r="3.5" fill={color} />
        ))}
        <text x={L} y={H - 8} fontSize="9" fill="currentColor" opacity="0.6">
          1
        </text>
        <text x={W - R} y={H - 8} textAnchor="end" fontSize="9" fill="currentColor" opacity="0.6">
          {series.length}
        </text>
      </svg>
      <figcaption className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
        <span className="flex items-center gap-1">
          <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-blue-600" /> {t('growth.expected')}
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: color }} /> {t('growth.actual')}
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-4 rounded-sm bg-blue-600/10" /> {t('growth.band')}
        </span>
      </figcaption>
    </figure>
  );
}
