// src/components/History.tsx
import { useTranslation } from 'react-i18next';
import { getLevel } from '../domain/levels';
import type { DayPoint } from '../domain/progress';

interface Props {
  points: DayPoint[];
}

export function History({ points }: Props) {
  const { t, i18n } = useTranslation();
  const weekday = new Intl.DateTimeFormat(i18n.resolvedLanguage ?? 'en', { weekday: 'short', timeZone: 'UTC' });

  return (
    <section aria-labelledby="history-title" data-testid="history">
      <h2 id="history-title" className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {t('history.title')}
      </h2>
      <ol className="flex h-32 items-end gap-2">
        {points.map((p) => {
          const label = weekday.format(new Date(`${p.dateKey}T00:00:00Z`));
          const value = p.value;
          return (
            <li key={p.dateKey} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {value === null ? '–' : value}
              </span>
              <div
                className="w-full rounded-md"
                title={value === null ? t('history.empty') : t('battery.value', { value })}
                style={{
                  height: value === null ? '4px' : `${Math.max(4, value * 0.8)}px`,
                  backgroundColor: value === null ? 'rgba(100,116,139,0.25)' : getLevel(value).color,
                }}
              />
              <span className="text-xs text-slate-500 dark:text-slate-400">{label}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
