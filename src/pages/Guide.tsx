// src/pages/Guide.tsx
import { useTranslation } from 'react-i18next';
import { LEVELS } from '../domain/levels';
import { card, PageTitle } from './PageCard';

interface Step {
  title: string;
  body: string;
}

export function Guide() {
  const { t } = useTranslation();
  const steps = t('guide.steps', { returnObjects: true }) as Step[];
  const tips = t('guide.tips', { returnObjects: true }) as string[];

  return (
    <div className="space-y-5" data-testid="guide-page">
      <PageTitle intro={t('guide.intro')}>{t('guide.title')}</PageTitle>
      <ol className="space-y-3">
        {steps.map((s, i) => (
          <li key={s.title} className={`${card} flex gap-4`}>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-600 text-sm font-bold text-white" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <h3 className="font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <section className={card} aria-labelledby="guide-levels">
        <h3 id="guide-levels" className="font-semibold">{t('guide.levelsTitle')}</h3>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t('guide.levelsBody')}</p>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {LEVELS.map((l) => (
            <li key={l.id} className="rounded-lg border border-slate-200 p-2 text-xs dark:border-slate-700">
              <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ backgroundColor: l.color }} aria-hidden="true" />
              <span className="font-semibold">L{l.id}</span> {t(`levels.l${l.id}`)}
              <span className="block text-slate-500 dark:text-slate-400">
                {l.min}–{Math.min(l.max, 100)}%
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className={card} aria-labelledby="guide-tips">
        <h3 id="guide-tips" className="font-semibold">{t('guide.tipsTitle')}</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
          {tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
