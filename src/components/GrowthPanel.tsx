// src/components/GrowthPanel.tsx
import { useTranslation } from 'react-i18next';
import type { LevelProgressReport } from '../domain/growth';
import { LEVEL_GROWTH } from '../domain/growth';
import { LEVELS, type LevelId } from '../domain/levels';
import { GrowthChart } from './Charts';

interface Props {
  level: LevelId;
  report: LevelProgressReport | null;
}

const STATUS_TONE: Record<string, string> = {
  ahead: 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200',
  on_track: 'bg-sky-50 text-sky-900 dark:bg-sky-950/40 dark:text-sky-200',
  behind: 'bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200',
  untimed: 'bg-slate-50 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
};

/** Current level progress (chart) plus the growth-strategy infographic for all levels. */
export function GrowthPanel({ level, report }: Props) {
  const { t } = useTranslation();
  const color = LEVELS[level].color;
  const principles = t('growth.principles', { returnObjects: true }) as unknown as string[];
  const maxDays = Math.max(...LEVEL_GROWTH.map((g) => g.days ?? 0));

  return (
    <section
      aria-labelledby="growth-title"
      data-testid="growth-panel"
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div>
        <h2 id="growth-title" className="font-semibold">
          {t('growth.title')} · L{level} {t(`levels.l${level}`)}
        </h2>
        {report ? (
          <p className="text-sm text-slate-600 dark:text-slate-300" data-testid="growth-day">
            {report.totalDays ? t('growth.day', { day: report.day, total: report.totalDays }) : t('growth.dayUntimed', { day: report.day })}
          </p>
        ) : (
          <p className="text-sm text-slate-600 dark:text-slate-300">{t('growth.noData')}</p>
        )}
      </div>

      {report && (
        <>
          <GrowthChart series={report.series} color={color} />
          <div className="grid gap-2 sm:grid-cols-2">
            <p className={`rounded-xl p-3 text-sm ${STATUS_TONE[report.status]}`} data-testid="growth-status" data-status={report.status}>
              {t(`growth.status.${report.status}`)}
            </p>
            <div className="space-y-2 text-sm">
              <p>{t('growth.position', { value: report.actual })}</p>
              <div>
                <p data-testid="growth-task-rate">{t('growth.taskRate', { rate: report.taskRate, target: report.taskTarget })}</p>
                <div className="relative mt-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${report.taskRate}%` }} />
                  <div className="absolute top-[-3px] h-3.5 w-0.5 bg-slate-700 dark:bg-slate-200" style={{ left: `${report.taskTarget}%` }} />
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800" data-testid="growth-strategy">
        <h3 className="font-semibold">{t('growth.strategyTitle')}</h3>
        <p className="text-sm text-slate-600 dark:text-slate-300">{t('growth.strategyIntro')}</p>
        <ol className="space-y-3">
          {LEVEL_GROWTH.filter((g) => g.level >= 2).map((g) => (
            <li key={g.level} className={`rounded-xl p-3 ${g.level === level ? 'ring-2 ring-sky-400' : 'bg-slate-50 dark:bg-slate-800/60'}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-semibold">
                  <span className="me-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: LEVELS[g.level].color }} />
                  L{g.level} · {t(`levels.l${g.level}`)}
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  {g.days === null
                    ? t('growth.untimed')
                    : `${t('growth.daysValue', { count: g.days })} · ${t('growth.pointsValue', { count: g.points })} · ${t('growth.perDayValue', { value: g.pointsPerDay })}`}
                  {' · '}
                  {t('growth.colTasks')} {g.taskTarget}%
                </span>
              </div>
              {g.days !== null && (
                <div className="mt-2" aria-label={g.weekTargets.map((pct, i) => t('growth.weekly', { week: i + 1, pct })).join(', ')}>
                  <div className="flex h-4 overflow-hidden rounded-md bg-white" style={{ width: `${(g.days / maxDays) * 100}%` }}>
                    {g.weekTargets.map((pct, i) => (
                      <div
                        key={i}
                        className="flex flex-1 items-center justify-center border-e border-white text-[10px] font-semibold text-slate-900 last:border-e-0 dark:border-slate-900"
                        style={{ backgroundColor: `${LEVELS[g.level].color}${Math.round((0.3 + (0.7 * pct) / 100) * 255).toString(16).padStart(2, '0')}` }}
                        title={t('growth.weekly', { week: i + 1, pct })}
                      >
                        {pct}%
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ol>
        <ul className="list-disc space-y-1 ps-5 text-sm text-slate-700 dark:text-slate-300">
          {Array.isArray(principles) && principles.map((p) => <li key={p}>{p}</li>)}
        </ul>
      </div>
    </section>
  );
}
