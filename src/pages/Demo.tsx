// src/pages/Demo.tsx
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/layout/Icon';
import { DEMO_URL, REPO_URL } from '../config';
import { card, PageTitle } from './PageCard';

interface DemoProps {
  /** True when loading would not overwrite anything. */
  isEmpty: boolean;
  onLoadSample: () => void;
}

export function Demo({ isEmpty, onLoadSample }: DemoProps) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = () => {
    onLoadSample();
    setConfirming(false);
    setLoaded(true);
  };

  return (
    <div className="space-y-5" data-testid="demo-page">
      <PageTitle intro={t('demo.intro')}>{t('demo.title')}</PageTitle>

      <section className={`${card} space-y-3`}>
        <div className="flex flex-col gap-2 sm:flex-row">
          <a
            href={DEMO_URL}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="demo-open"
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-3 font-semibold text-white hover:bg-sky-800"
          >
            <Icon name="demo" /> {t('demo.open')}
          </a>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-3 font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <Icon name="github" /> {t('demo.repo')}
          </a>
        </div>
        <p className="break-all text-center text-xs text-slate-500 dark:text-slate-400">{DEMO_URL}</p>
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{t('demo.statusTitle')}:</span>
          <a href={`${REPO_URL}/actions`} target="_blank" rel="noopener noreferrer">
            <img src={`${REPO_URL}/actions/workflows/ci.yml/badge.svg`} alt="CI" className="h-5" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          </a>
          <a href={`${REPO_URL}/actions/workflows/pages.yml`} target="_blank" rel="noopener noreferrer">
            <img src={`${REPO_URL}/actions/workflows/pages.yml/badge.svg`} alt={t('demo.pages')} className="h-5" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          </a>
        </div>
      </section>

      <section className={`${card} space-y-3`} aria-labelledby="demo-sample">
        <h3 id="demo-sample" className="font-semibold">{t('demo.sampleTitle')}</h3>
        <p className="text-sm text-slate-600 dark:text-slate-300">{t('demo.sampleBody')}</p>
        {confirming ? (
          <div className="space-y-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" role="alert">
            <p>{t('demo.confirm')}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={load} data-testid="demo-confirm" className="rounded-lg bg-amber-600 px-3 py-2 font-semibold text-white hover:bg-amber-700">
                {t('demo.confirmYes')}
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="rounded-lg border border-amber-400 px-3 py-2 font-semibold">
                {t('demo.cancel')}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            data-testid="demo-load"
            onClick={() => (isEmpty ? load() : setConfirming(true))}
            className="w-full rounded-xl border border-sky-600 px-4 py-3 font-semibold text-sky-700 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/40"
          >
            {t('demo.load')}
          </button>
        )}
        {loaded && (
          <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400" data-testid="demo-loaded">
            {t('demo.loaded')} {t('demo.clearHint')}
          </p>
        )}
      </section>
    </div>
  );
}
