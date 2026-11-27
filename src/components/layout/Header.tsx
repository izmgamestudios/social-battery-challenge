// src/components/layout/Header.tsx
import { useEffect, useRef, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { routeHref, type Route } from '../../routes';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { Icon } from './Icon';
import { BOTTOM_ROUTES, NAV_GROUPS, type NavItem } from './navItems';

interface HeaderProps {
  route: Route;
  onNavigate: (route: Route) => void;
  menuOpen: boolean;
  onMenuOpenChange: (open: boolean) => void;
}

const Logo = () => (
  <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
    <rect x="8" y="5" width="16" height="25" rx="3" fill="none" stroke="#0ea5e9" strokeWidth="2.5" />
    <rect x="12" y="2" width="8" height="3" rx="1" fill="#0ea5e9" />
    <rect x="11" y="15" width="10" height="12" rx="1.5" fill="#22c55e" />
  </svg>
);

export function Header({ route, onNavigate, menuOpen, onMenuOpenChange }: HeaderProps) {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onMenuOpenChange(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    panelRef.current?.querySelector<HTMLElement>('a,button')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen, onMenuOpenChange]);

  const go = (next: Route) => (e: MouseEvent) => {
    e.preventDefault();
    onMenuOpenChange(false);
    onNavigate(next);
  };

  const renderItem = (item: NavItem) => {
    const label = t(`nav.${item.id}`);
    const desc = t(`nav.desc.${item.id}`);
    const active = item.kind === 'route' && item.id === route;
    const cls = `group flex gap-3 rounded-xl p-3 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:hover:bg-slate-800 ${
      active ? 'bg-sky-50 dark:bg-sky-950/50' : ''
    }`;
    const body = (
      <>
        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}>
          <Icon name={item.icon} />
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1 font-medium">
            {label}
            {item.kind === 'link' && <Icon name="external" className="h-3.5 w-3.5 opacity-60" />}
          </span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">{desc}</span>
        </span>
      </>
    );
    return (
      <li key={item.id}>
        {item.kind === 'route' ? (
          <a href={routeHref(item.id)} onClick={go(item.id)} className={cls} aria-current={active ? 'page' : undefined} data-testid={`menu-${item.id}`}>
            {body}
          </a>
        ) : (
          <a href={item.href} target="_blank" rel="noopener noreferrer" className={cls} data-testid={`menu-${item.id}`}>
            {body}
          </a>
        )}
      </li>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-sky-600 focus:px-3 focus:py-2 focus:text-white">
        {t('nav.skip')}
      </a>
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
        <a href={routeHref('today')} onClick={go('today')} className="flex min-w-0 items-center gap-2 font-bold" data-testid="brand">
          <Logo />
          <span className="truncate">
            <h1 className="truncate text-base sm:text-lg">{t('app.title')}</h1>
          </span>
        </a>

        <nav aria-label={t('nav.main')} className="ml-auto hidden items-center gap-1 md:flex">
          {BOTTOM_ROUTES.map((r) => (
            <a
              key={r.id}
              href={routeHref(r.id)}
              onClick={go(r.id)}
              aria-current={route === r.id ? 'page' : undefined}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-slate-100 dark:hover:bg-slate-800 ${
                route === r.id ? 'text-sky-700 dark:text-sky-400' : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              {t(`nav.${r.id}`)}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-2">
          <LanguageSwitcher />
          <button
            ref={toggleRef}
            type="button"
            onClick={() => onMenuOpenChange(!menuOpen)}
            aria-expanded={menuOpen}
            aria-controls="mega-menu"
            aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            data-testid="menu-toggle"
            className="flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <Icon name={menuOpen ? 'close' : 'menu'} />
            <span className="hidden md:inline">{t('nav.menu')}</span>
            <Icon name="chevron" className={`hidden h-4 w-4 transition md:inline ${menuOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <>
          <button
            type="button"
            aria-label={t('nav.closeMenu')}
            tabIndex={-1}
            className="fixed inset-0 top-14 z-40 cursor-default bg-slate-900/30"
            onClick={() => onMenuOpenChange(false)}
            data-testid="menu-backdrop"
          />
          <div
            id="mega-menu"
            ref={panelRef}
            data-testid="mega-menu"
            className="absolute inset-x-0 top-14 z-50 max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-b border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-950"
          >
            <div className="mx-auto grid max-w-5xl gap-6 px-4 py-5 md:grid-cols-3">
              {NAV_GROUPS.map((group) => (
                <section key={group.id} aria-labelledby={`menu-group-${group.id}`}>
                  <h2 id={`menu-group-${group.id}`} className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {t(`nav.groups.${group.id}`)}
                  </h2>
                  <ul className="space-y-1">{group.items.map(renderItem)}</ul>
                </section>
              ))}
            </div>
          </div>
        </>
      )}
    </header>
  );
}
