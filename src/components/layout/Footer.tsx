// src/components/layout/Footer.tsx
import { useTranslation } from 'react-i18next';
import { AUTHOR, DEMO_URL, REPO_URL } from '../../config';
import { routeHref, type Route } from '../../routes';
import { Icon } from './Icon';
import { scrollBehavior } from '../../motion';

interface FooterProps {
  onNavigate: (route: Route) => void;
  year: number;
}

const linkCls = 'inline-flex items-center gap-2 rounded hover:text-sky-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:hover:text-sky-400';

export function Footer({ onNavigate, year }: FooterProps) {
  const { t } = useTranslation();

  const routeLink = (id: Route) => (
    <li key={id}>
      <a
        href={routeHref(id)}
        onClick={(e) => {
          e.preventDefault();
          onNavigate(id);
        }}
        className={linkCls}
      >
        {t(`nav.${id}`)}
      </a>
    </li>
  );

  return (
    <footer className="mt-10 border-t border-slate-200 bg-white text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300" data-testid="site-footer">
      <div className="mx-auto grid max-w-5xl grid-cols-2 gap-8 px-4 py-8 lg:grid-cols-4">
        <section className="col-span-2 lg:col-span-1">
          <p className="font-semibold text-slate-900 dark:text-slate-100">{t('app.title')}</p>
          <p className="mt-2">{t('footer.about')}</p>
          <p className="mt-2 text-xs">{t('app.disclaimer')}</p>
        </section>

        <section aria-labelledby="footer-app">
          <h2 id="footer-app" className="mb-2 font-semibold text-slate-900 dark:text-slate-100">{t('footer.app')}</h2>
          <ul className="space-y-1.5">{(['today', 'progress', 'plan', 'community', 'data'] as Route[]).map(routeLink)}</ul>
        </section>

        <section aria-labelledby="footer-help">
          <h2 id="footer-help" className="mb-2 font-semibold text-slate-900 dark:text-slate-100">{t('footer.help')}</h2>
          <ul className="space-y-1.5">
            {(['guide', 'faq', 'credits', 'demo'] as Route[]).map(routeLink)}
            <li>
              <a href={`${REPO_URL}/blob/main/SAFETY.md`} target="_blank" rel="noopener noreferrer" className={linkCls}>
                {t('nav.safety')}
              </a>
            </li>
          </ul>
        </section>

        <section aria-labelledby="footer-contact" data-testid="footer-contact" className="col-span-2 lg:col-span-1">
          <h2 id="footer-contact" className="mb-2 font-semibold text-slate-900 dark:text-slate-100">{t('footer.contact')}</h2>
          <p className="font-medium text-slate-900 dark:text-slate-100">{AUTHOR.name}</p>
          <p className="text-xs">{AUTHOR.studio}</p>
          <ul className="mt-2 space-y-1.5">
            <li>
              <a href={AUTHOR.linkedin} target="_blank" rel="noopener noreferrer" className={linkCls} data-testid="contact-linkedin">
                <Icon name="linkedin" className="h-4 w-4" /> {t('footer.linkedin')}
              </a>
            </li>
            <li>
              <a href={`mailto:${AUTHOR.email}`} className={`${linkCls} break-all`} data-testid="contact-email">
                <Icon name="mail" className="h-4 w-4" /> {AUTHOR.email}
              </a>
            </li>
            <li>
              <a href={`tel:${AUTHOR.phone}`} className={linkCls} data-testid="contact-phone">
                <Icon name="phone" className="h-4 w-4" /> {AUTHOR.phoneDisplay}
              </a>
            </li>
            <li>
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={linkCls}>
                <Icon name="github" className="h-4 w-4" /> GitHub
              </a>
            </li>
          </ul>
        </section>
      </div>
      <div className="border-t border-slate-200 dark:border-slate-800">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-4 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>{t('footer.rights', { year, name: AUTHOR.name })} · <a href={`${REPO_URL}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">{t('footer.license')}</a></p>
          <div className="flex gap-4">
            <a href={DEMO_URL} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">{t('footer.demo')}</a>
            <button type="button" onClick={() => window.scrollTo?.({ top: 0, behavior: scrollBehavior() })} className="inline-flex items-center gap-1 underline-offset-4 hover:underline">
              <Icon name="up" className="h-3.5 w-3.5" /> {t('footer.backToTop')}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
