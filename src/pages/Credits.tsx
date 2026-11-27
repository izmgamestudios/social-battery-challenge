// src/pages/Credits.tsx
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/layout/Icon';
import { AUTHOR, REPO_URL } from '../config';
import { COMFORT_STEPS } from '../domain/comfort';
import { card, PageTitle } from './PageCard';

const OSS = [
  { name: 'React', url: 'https://react.dev' },
  { name: 'Vite', url: 'https://vite.dev' },
  { name: 'TypeScript', url: 'https://www.typescriptlang.org' },
  { name: 'Tailwind CSS', url: 'https://tailwindcss.com' },
  { name: 'i18next', url: 'https://www.i18next.com' },
  { name: 'Vitest', url: 'https://vitest.dev' },
  { name: 'Testing Library', url: 'https://testing-library.com' },
  { name: 'Playwright', url: 'https://playwright.dev' },
  { name: 'Oxlint', url: 'https://oxc.rs' },
];

const link = 'text-sky-700 underline-offset-4 hover:underline dark:text-sky-400';

export function Credits() {
  const { t } = useTranslation();
  const sources = [...new Map(COMFORT_STEPS.map((s) => [s.source.url, s.source])).values()];

  return (
    <div className="space-y-5" data-testid="credits-page">
      <PageTitle>{t('credits.title')}</PageTitle>

      <section className={card} aria-labelledby="credits-maker" data-testid="credits-maker">
        <h3 id="credits-maker" className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t('credits.makerTitle')}</h3>
        <p className="mt-2 text-xl font-bold">{AUTHOR.name}</p>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {AUTHOR.studio} · {t('credits.makerBody')}
        </p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-3">
          <li>
            <a href={AUTHOR.linkedin} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
              <Icon name="linkedin" /> LinkedIn
            </a>
          </li>
          <li>
            <a href={`mailto:${AUTHOR.email}`} className="flex items-center gap-2 break-all rounded-xl border border-slate-200 p-3 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
              <Icon name="mail" /> {AUTHOR.email}
            </a>
          </li>
          <li>
            <a href={`tel:${AUTHOR.phone}`} className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
              <Icon name="phone" /> {AUTHOR.phoneDisplay}
            </a>
          </li>
        </ul>
      </section>

      <section className={card} aria-labelledby="credits-research">
        <h3 id="credits-research" className="font-semibold">{t('credits.researchTitle')}</h3>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t('credits.researchBody')}</p>
        <ul className="mt-3 space-y-1 text-sm">
          {sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className={link}>
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className={card} aria-labelledby="credits-oss">
        <h3 id="credits-oss" className="font-semibold">{t('credits.ossTitle')}</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {OSS.map((o) => (
            <li key={o.name}>
              <a href={o.url} target="_blank" rel="noopener noreferrer" className="inline-block rounded-full bg-slate-100 px-3 py-1 text-sm font-medium hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700">
                {o.name}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className={card} aria-labelledby="credits-contrib">
        <h3 id="credits-contrib" className="font-semibold">{t('credits.contributorsTitle')}</h3>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t('credits.contributorsBody')}</p>
        <a href={`${REPO_URL}/graphs/contributors`} target="_blank" rel="noopener noreferrer" className={`mt-2 inline-block text-sm font-medium ${link}`}>
          {t('credits.contributorsLink')}
        </a>
      </section>

      <section className={card} aria-labelledby="credits-license">
        <h3 id="credits-license" className="font-semibold">{t('credits.licenseTitle')}</h3>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t('credits.licenseBody')}</p>
        <a href={`${REPO_URL}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer" className={`mt-2 inline-block text-sm font-medium ${link}`}>
          LICENSE
        </a>
      </section>
    </div>
  );
}
