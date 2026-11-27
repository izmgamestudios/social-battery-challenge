// src/components/LanguageSwitcher.tsx
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, toAppLanguage } from '../i18n';

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const current = toAppLanguage(i18n.resolvedLanguage);

  return (
    <select
      aria-label={t('lang.label')}
      data-testid="lang-switch"
      value={current}
      onChange={(e) => void i18n.changeLanguage(e.target.value)}
      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900"
    >
      {SUPPORTED_LANGUAGES.map((lng) => (
        <option key={lng} value={lng}>
          {t(`lang.${lng}`)}
        </option>
      ))}
    </select>
  );
}
