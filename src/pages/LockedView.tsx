// src/pages/LockedView.tsx
import { useTranslation } from 'react-i18next';
import { card } from './PageCard';

interface LockedViewProps {
  reason: 'support' | 'checkin';
  onToday: () => void;
}

/** Shown on Progress, Plan and Community while the battery is low or before the first check-in. */
export function LockedView({ reason, onToday }: LockedViewProps) {
  const { t } = useTranslation();
  return (
    <section className={`${card} space-y-3 text-center`} data-testid={`locked-${reason}`}>
      {reason === 'support' ? (
        <>
          <h3 className="font-semibold">{t('nav.lockedTitle')}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300">{t('nav.lockedBody')}</p>
        </>
      ) : (
        <p className="text-sm text-slate-600 dark:text-slate-300">{t('task.locked')}</p>
      )}
      <button type="button" onClick={onToday} className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700">
        {t('nav.goToday')}
      </button>
    </section>
  );
}
