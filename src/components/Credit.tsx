// src/components/Credit.tsx
import { useTranslation } from 'react-i18next';

/** Small "Suggested by @handle" line for accepted community tasks. */
export function Credit({ handle, className = '' }: { handle: string; className?: string }) {
  const { t } = useTranslation();
  return (
    <a
      href={`https://github.com/${encodeURIComponent(handle)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('layers.suggestedByLabel', { handle })}
      data-testid="task-credit"
      className={`inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 hover:underline dark:bg-amber-900/40 dark:text-amber-200 ${className}`}
    >
      <span aria-hidden="true">★</span>
      {t('layers.suggestedBy', { handle })}
    </a>
  );
}
