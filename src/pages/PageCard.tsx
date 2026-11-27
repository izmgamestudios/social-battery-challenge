// src/pages/PageCard.tsx
import type { ReactNode } from 'react';

export const card = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900';

export function PageTitle({ children, intro }: { children: ReactNode; intro?: ReactNode }) {
  return (
    <div className="space-y-1">
      <h2 className="text-2xl font-bold" data-testid="page-title">{children}</h2>
      {intro && <p className="text-slate-600 dark:text-slate-300">{intro}</p>}
    </div>
  );
}
