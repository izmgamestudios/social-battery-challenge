// src/routes.test.ts
import { describe, expect, it } from 'vitest';
import { parseHash, routeHref } from './routes';

describe('routes', () => {
  it('parses hashes and falls back to today', () => {
    expect(parseHash('#/guide')).toBe('guide');
    expect(parseHash('#faq')).toBe('faq');
    expect(parseHash('#/demo?x=1')).toBe('demo');
    expect(parseHash('')).toBe('today');
    expect(parseHash('#/nope')).toBe('today');
    expect(routeHref('credits')).toBe('#/credits');
  });
});
