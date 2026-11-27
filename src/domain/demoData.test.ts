// src/domain/demoData.test.ts
import { describe, expect, it } from 'vitest';
import { buildBoard, countByStatus } from './board';
import { buildDemoState, DEMO_DAYS, isEmptyState } from './demoData';
import { createInitialState } from './progress';
import { parseState } from './storage';

describe('demo data', () => {
  const today = '2026-11-27';
  const s = buildDemoState(today, 1);

  it('covers three weeks ending today, with today open', () => {
    expect(Object.keys(s.checkins)).toHaveLength(DEMO_DAYS);
    expect(s.lastCheckin).toBe(today);
    expect(s.completed[today]).toBeUndefined();
    expect(s.xp).toBeGreaterThan(0);
    expect(s.streak).toBe(DEMO_DAYS);
  });

  it('has done, cancelled and missed tasks and weekly checks', () => {
    const counts = countByStatus(buildBoard(s, today, 3, []));
    expect(counts.done).toBeGreaterThan(10);
    expect(counts.cancelled).toBeGreaterThan(0);
    expect(counts.missed).toBeGreaterThan(0);
    expect(Object.keys(s.selfTests).length).toBeGreaterThanOrEqual(3);
  });

  it('is valid stored data', () => {
    expect(parseState(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it('detects an empty state', () => {
    expect(isEmptyState(createInitialState())).toBe(true);
    expect(isEmptyState(s)).toBe(false);
  });
});
