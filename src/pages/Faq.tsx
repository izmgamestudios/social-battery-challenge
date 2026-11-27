// src/pages/Faq.tsx
import { useTranslation } from 'react-i18next';
import { card, PageTitle } from './PageCard';

interface Item {
  q: string;
  a: string;
}

export function Faq() {
  const { t } = useTranslation();
  const items = t('faq.items', { returnObjects: true }) as Item[];

  return (
    <div className="space-y-5" data-testid="faq-page">
      <PageTitle>{t('faq.title')}</PageTitle>
      <div className={`${card} divide-y divide-slate-200 p-0 dark:divide-slate-800`}>
        {items.map((item, i) => (
          <details key={item.q} className="group px-5 py-4" open={i === 0} data-testid="faq-item">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400">
              {item.q}
              <span className="text-slate-400 transition group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{item.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
