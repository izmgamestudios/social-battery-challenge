// src/components/SafetyScreen.tsx
import { useTranslation } from 'react-i18next';
import { getCrisisResources } from '../domain/crisisResources';
import { toAppLanguage } from '../i18n';

const linkBtn =
  'block w-full rounded-xl px-4 py-3 text-center font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400';

export function SafetyScreen() {
  const { t, i18n } = useTranslation();
  const res = getCrisisResources(toAppLanguage(i18n.resolvedLanguage));

  return (
    <section
      role="alert"
      aria-live="polite"
      data-testid="safety-screen"
      className="space-y-4 rounded-2xl border border-slate-300 bg-white p-6 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900"
    >
      <h2 className="text-xl font-semibold">{t('safety.title')}</h2>
      <p className="text-slate-600 dark:text-slate-300">{t('safety.body')}</p>
      <div className="space-y-2">
        {res.emergencyNumber ? (
          <a href={`tel:${res.emergencyNumber}`} className={`${linkBtn} bg-sky-600 text-white hover:bg-sky-700`}>
            {t('safety.emergency', { number: res.emergencyNumber })}
          </a>
        ) : (
          <p className="font-medium">{t('safety.emergencyGeneric')}</p>
        )}
        <a
          href={res.directoryUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${linkBtn} border border-slate-300 hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800`}
        >
          {t('safety.directory')}
        </a>
        {res.professionalUrl && (
          <a
            href={res.professionalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${linkBtn} text-sky-700 underline-offset-4 hover:underline dark:text-sky-400`}
          >
            {t('safety.professional')}
          </a>
        )}
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-300">{t('safety.message')}</p>
      <p className="text-sm text-slate-500 dark:text-slate-400">{t('safety.gentle')}</p>
    </section>
  );
}
