// src/components/AscentPlan.tsx
import { useTranslation } from 'react-i18next';
import { buildAscentPlan, plannedWeeks } from '../domain/ladder';
import { LEVELS, type LevelId } from '../domain/levels';

interface Props {
  current: LevelId;
  todayKey: string;
}

export function AscentPlan({ current, todayKey }: Props) {
  const { t, i18n } = useTranslation();
  const rows = buildAscentPlan(current, todayKey);
  const total = plannedWeeks(rows);
  const fmt = new Intl.DateTimeFormat(i18n.resolvedLanguage ?? 'en', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const day = (key: string) => fmt.format(new Date(`${key}T00:00:00Z`));

  return (
    <section
      aria-labelledby="plan-title"
      data-testid="ascent-plan"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <h2 id="plan-title" className="font-semibold">
        {t('plan.title')}
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-300">{t('plan.intro')}</p>
      <ol className="relative mt-4 space-y-0 border-s-2 border-slate-200 ps-5 dark:border-slate-700">
        {rows.map((row) => {
          const color = LEVELS[row.level].color;
          const detail =
            row.status === 'done'
              ? t('plan.done')
              : row.startKey && row.endKey
                ? `${t('plan.weeks', { count: row.weeks ?? 0 })} · ${t('plan.range', { start: day(row.startKey), end: day(row.endKey) })}`
                : row.level < 2
                  ? t('plan.support')
                  : t('plan.ongoing');
          return (
            <li
              key={row.level}
              data-testid={`plan-${row.level}`}
              data-status={row.status}
              className={`relative pb-4 last:pb-0 ${row.status === 'done' ? 'text-slate-500 dark:text-slate-400' : ''}`}
            >
              <span
                className={`absolute -start-[27px] top-1 h-3 w-3 rounded-full ring-4 ring-white dark:ring-slate-900 ${row.status === 'current' ? 'scale-125' : ''}`}
                style={{ backgroundColor: row.status === 'upcoming' ? 'rgb(203 213 225)' : color }}
              />
              <p className={`text-sm ${row.status === 'current' ? 'font-semibold' : 'font-medium'}`}>
                L{row.level} · {t(`levels.l${row.level}`)}
                <span className="ms-2 whitespace-nowrap text-xs font-normal text-slate-500 dark:text-slate-400">
                  {t(row.isCap ? 'ladder.dailyCap' : 'ladder.daily', { count: row.dailyMinutes })}
                </span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{detail}</p>
            </li>
          );
        })}
      </ol>
      {total > 0 && (
        <p className="mt-4 text-sm font-medium" data-testid="plan-total">
          {t('plan.total', { count: total })}
        </p>
      )}
    </section>
  );
}
