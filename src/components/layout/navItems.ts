// src/components/layout/navItems.ts
import { REPO_URL } from '../../config';
import type { Route } from '../../routes';
import type { IconName } from './Icon';

export type NavItem =
  | { kind: 'route'; id: Route; icon: IconName }
  | { kind: 'link'; id: 'github' | 'issue' | 'safety'; icon: IconName; href: string };

export interface NavGroup {
  id: 'app' | 'community' | 'help';
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'app',
    items: [
      { kind: 'route', id: 'today', icon: 'today' },
      { kind: 'route', id: 'progress', icon: 'progress' },
      { kind: 'route', id: 'plan', icon: 'plan' },
      { kind: 'route', id: 'data', icon: 'data' },
    ],
  },
  {
    id: 'community',
    items: [
      { kind: 'route', id: 'community', icon: 'community' },
      { kind: 'route', id: 'demo', icon: 'demo' },
      { kind: 'link', id: 'github', icon: 'github', href: REPO_URL },
      { kind: 'link', id: 'issue', icon: 'issue', href: `${REPO_URL}/issues/new/choose` },
    ],
  },
  {
    id: 'help',
    items: [
      { kind: 'route', id: 'guide', icon: 'guide' },
      { kind: 'route', id: 'faq', icon: 'faq' },
      { kind: 'route', id: 'credits', icon: 'credits' },
      { kind: 'link', id: 'safety', icon: 'safety', href: `${REPO_URL}/blob/main/SAFETY.md` },
    ],
  },
];

/** The bottom bar on phones: four destinations plus "More", which opens the full menu. */
export const BOTTOM_ROUTES: Array<{ id: Route; icon: IconName }> = [
  { id: 'today', icon: 'today' },
  { id: 'progress', icon: 'progress' },
  { id: 'plan', icon: 'plan' },
  { id: 'guide', icon: 'guide' },
];
