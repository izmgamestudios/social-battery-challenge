// src/routes.ts
import { useCallback, useEffect, useState } from 'react';

export const ROUTES = ['today', 'progress', 'plan', 'community', 'data', 'guide', 'faq', 'credits', 'demo'] as const;
export type Route = (typeof ROUTES)[number];

export const DEFAULT_ROUTE: Route = 'today';

/** `#/guide` → 'guide'; anything unknown falls back to today. */
export const parseHash = (hash: string): Route => {
  const id = hash.replace(/^#\/?/, '').split(/[?/]/)[0];
  return (ROUTES as readonly string[]).includes(id) ? (id as Route) : DEFAULT_ROUTE;
};

export const routeHref = (route: Route): string => `#/${route}`;

const currentHash = (): string => (typeof window === 'undefined' ? '' : window.location.hash);

/** Hash routing works on GitHub Pages and inside sandboxed frames without server rewrites. */
export function useRoute(): [Route, (next: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parseHash(currentHash()));

  useEffect(() => {
    const onChange = () => setRoute(parseHash(currentHash()));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback((next: Route) => {
    setRoute(next);
    try {
      if (parseHash(currentHash()) !== next) window.history.pushState(null, '', routeHref(next));
    } catch {
      // Some sandboxed frames block history changes; in-memory routing still works.
    }
    window.scrollTo?.({ top: 0 });
  }, []);

  return [route, navigate];
}
