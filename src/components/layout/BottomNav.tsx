// src/components/layout/BottomNav.tsx
import { useTranslation } from 'react-i18next';
import { routeHref, type Route } from '../../routes';
import { Icon } from './Icon';
import { BOTTOM_ROUTES } from './navItems';

interface BottomNavProps {
  route: Route;
  onNavigate: (route: Route) => void;
  menuOpen: boolean;
  onMore: () => void;
}

const isBottom = (route: Route) => BOTTOM_ROUTES.some((r) => r.id === route);

/** Phone-only tab bar. Desktop uses the header links and mega menu instead. */
export function BottomNav({ route, onNavigate, menuOpen, onMore }: BottomNavProps) {
  const { t } = useTranslation();
  const item = 'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition focus:outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-slate-800';

  return (
    <nav
      aria-label={t('nav.bottom')}
      data-testid="bottom-nav"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-950/95"
    >
      <ul className="mx-auto flex max-w-xl">
        {BOTTOM_ROUTES.map((r) => {
          const active = route === r.id && !menuOpen;
          return (
            <li key={r.id} className="flex flex-1">
              <a
                href={routeHref(r.id)}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(r.id);
                }}
                aria-current={active ? 'page' : undefined}
                data-testid={`bnav-${r.id}`}
                className={`${item} ${active ? 'text-sky-700 dark:text-sky-400' : 'text-slate-600 dark:text-slate-300'}`}
              >
                <Icon name={r.icon} className="h-6 w-6" />
                {t(`nav.${r.id}`)}
              </a>
            </li>
          );
        })}
        <li className="flex flex-1">
          <button
            type="button"
            onClick={onMore}
            aria-expanded={menuOpen}
            aria-controls="mega-menu"
            data-testid="bnav-more"
            className={`${item} ${menuOpen || !isBottom(route) ? 'text-sky-700 dark:text-sky-400' : 'text-slate-600 dark:text-slate-300'}`}
          >
            <Icon name="more" className="h-6 w-6" />
            {t('nav.more')}
          </button>
        </li>
      </ul>
    </nav>
  );
}
