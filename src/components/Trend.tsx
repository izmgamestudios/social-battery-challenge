// src/components/Trend.tsx
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { TrendDay, TrendSummary } from '../domain/trend';

interface TrendProps {
  days: TrendDay[];
  summary: TrendSummary;
}

const W = 560;
const H = 200;
const PAD = { top: 12, right: 8, bottom: 24, left: 30 };
const LINE = '#0369a1'; // sky-700: 5.9:1 on white
const BAR = '#10b981';

/** 28 days of battery (line) and tasks done (bars), with a text summary and a data table. */
export function Trend({ days, summary }: TrendProps) {
  const { t, i18n } = useTranslation();
  const summaryId = useId();
  const lang = i18n.resolvedLanguage ?? 'en';
  const dayFmt = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const fmt = (key: string) => dayFmt.format(new Date(`${key}T00:00:00Z`));

  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const step = innerW / days.length;
  const x = (i: number) => PAD.left + step * i + step / 2;
  const y = (v: number) => PAD.top + innerH * (1 - v / 100);
  const maxTasks = Math.max(1, ...days.map((d) => d.tasks));
  const barH = (n: number) => (innerH * 0.45 * n) / maxTasks;

  // Break the line where a day has no check-in, so gaps stay honest.
  const segments: string[] = [];
  let current: string[] = [];
  days.forEach((d, i) => {
    if (d.battery === null) {
      if (current.length) segments.push(current.join(' '));
      current = [];
    } else current.push(`${x(i).toFixed(1)},${y(d.battery).toFixed(1)}`);
  });
  if (current.length) segments.push(current.join(' '));

  const changeText =
    summary.change === null
      ? t('trend.noChange')
      : summary.change > 0
        ? t('trend.up', { count: summary.change, from: summary.avgFirst, to: summary.avgLast })
        : summary.change < 0
          ? t('trend.down', { count: -summary.change, from: summary.avgFirst, to: summary.avgLast })
          : t('trend.flat', { value: summary.avgLast });

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      aria-labelledby="trend-title"
      data-testid="trend"
    >
      <h2 id="trend-title" className="font-semibold">
        {t('trend.title')}
      </h2>
      <p id={summaryId} className="mt-1 text-sm text-slate-600 dark:text-slate-300" data-testid="trend-summary">
        {summary.checkins === 0
          ? t('trend.empty')
          : `${changeText} ${t('trend.totals', { count: summary.checkins, tasks: summary.tasks, xp: summary.xp })}${
              summary.bestDay ? ` ${t('trend.best', { date: fmt(summary.bestDay) })}` : ''
            }`}
      </p>

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-auto w-full" role="img" aria-labelledby={`trend-title ${summaryId}`}>
        {[0, 50, 100].map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={0.15} />
            <text x={PAD.left - 6} y={y(v) + 4} textAnchor="end" fontSize={11} fill="currentColor" fillOpacity={0.75}>
              {v}
            </text>
          </g>
        ))}
        {days.map((d, i) =>
          d.tasks > 0 ? (
            <rect key={d.dateKey} x={x(i) - step * 0.3} y={PAD.top + innerH - barH(d.tasks)} width={step * 0.6} height={barH(d.tasks)} rx={2} fill={BAR} fillOpacity={0.55} />
          ) : null,
        )}
        {segments.map((points) => (
          <polyline key={points} points={points} fill="none" stroke={LINE} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {days.map((d, i) => (d.battery === null ? null : <circle key={d.dateKey} cx={x(i)} cy={y(d.battery)} r={2.5} fill={LINE} />))}
        {[0, 7, 14, 21, days.length - 1].map((i) =>
          days[i] ? (
            <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize={11} fill="currentColor" fillOpacity={0.75}>
              {fmt(days[i].dateKey)}
            </text>
          ) : null,
        )}
      </svg>

      <ul className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300" aria-hidden="true">
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4" style={{ backgroundColor: LINE }} /> {t('trend.legendBattery')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: BAR, opacity: 0.55 }} /> {t('trend.legendTasks')}
        </li>
      </ul>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-medium text-sky-700 dark:text-sky-400" data-testid="trend-table-toggle">
          {t('trend.showTable')}
        </summary>
        <div className="mt-2 max-h-72 overflow-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400" tabIndex={0} role="region" aria-label={t('trend.title')}>
          <table className="w-full text-left tabular-nums" data-testid="trend-table">
            <caption className="sr-only">{t('trend.title')}</caption>
            <thead className="sticky top-0 bg-white text-xs uppercase text-slate-600 dark:bg-slate-900 dark:text-slate-300">
              <tr>
                <th scope="col" className="py-1 pe-2">{t('report.date')}</th>
                <th scope="col" className="py-1 pe-2">{t('report.battery')}</th>
                <th scope="col" className="py-1 pe-2">{t('trend.tasks')}</th>
                <th scope="col" className="py-1">{t('stats.xp')}</th>
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.dateKey} className="border-t border-slate-100 dark:border-slate-800">
                  <th scope="row" className="py-1 pe-2 font-normal">{fmt(d.dateKey)}</th>
                  <td className="py-1 pe-2">{d.battery ?? '–'}</td>
                  <td className="py-1 pe-2">{d.tasks}</td>
                  <td className="py-1">{d.xp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
