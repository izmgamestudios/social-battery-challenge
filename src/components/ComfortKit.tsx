// src/components/ComfortKit.tsx
import { useTranslation } from 'react-i18next';
import { getComfortSteps } from '../domain/comfort';
import type { LevelId } from '../domain/levels';

interface Props {
  level: LevelId;
}

export function ComfortKit({ level }: Props) {
  const { t } = useTranslation();
  const steps = getComfortSteps(level);
  if (steps.length === 0) return null;

  return (
    <section
      aria-labelledby="comfort-title"
      data-testid="comfort-kit"
      className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <h2 id="comfort-title" className="font-semibold">
        {level === 0 ? t('comfort.titleL0') : t('comfort.titleL1')}
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-300">{t('comfort.intro')}</p>
      <ul className="space-y-3">
        {steps.map((step) => (
          <li key={step.id} data-testid={`comfort-${step.id}`} className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
            <p>{t(`comfort.steps.${step.id}`)}</p>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="whitespace-nowrap">{t('comfort.minutes', { count: step.minutes })}</span>
              <a
                href={step.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-700 underline underline-offset-2 dark:text-sky-400"
              >
                {t('comfort.source')}: {step.source.label}
              </a>
            </p>
          </li>
        ))}
      </ul>
      <p className="text-xs text-slate-500 dark:text-slate-400">{t('comfort.note')}</p>
    </section>
  );
}
