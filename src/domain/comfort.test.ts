// src/domain/comfort.test.ts
import { describe, expect, it } from 'vitest';
import { COMFORT_STEPS, getComfortSteps } from './comfort';
import { en } from '../i18n/locales/en';
import { tr } from '../i18n/locales/tr';

describe('comfort kit', () => {
  it('gives L0 only the three lowest-effort steps and L1 the whole kit', () => {
    expect(getComfortSteps(0).map((s) => s.id)).toEqual(['breath', 'touch', 'music']);
    expect(getComfortSteps(1)).toHaveLength(COMFORT_STEPS.length);
    expect(getComfortSteps(2)).toEqual([]);
  });

  it('cites an https open-access source and has both translations for every step', () => {
    for (const step of COMFORT_STEPS) {
      expect(step.source.url).toMatch(/^https:\/\//);
      expect(en.comfort.steps).toHaveProperty(step.id);
      expect(tr.comfort.steps).toHaveProperty(step.id);
    }
  });

  it('never suggests cold water or other sensory shock', () => {
    const all = [...Object.values(en.comfort.steps), ...Object.values(tr.comfort.steps)].join(' ').toLowerCase();
    for (const word of ['cold', 'ice', 'icy', 'soğuk', 'buz', 'buzlu']) {
      expect(all).not.toMatch(new RegExp(`(^|[^\\p{L}])${word}([^\\p{L}]|$)`, 'u'));
    }
  });
});
