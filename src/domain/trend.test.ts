// src/domain/trend.test.ts
import { describe, expect, it } from 'vitest';
import { buildDemoState } from './demoData';
import { applyCheckin, completeTask, createInitialState } from './progress';
import { getTrend, summarizeTrend, TREND_DAYS } from './trend';
import { WEEKLY_MULTIPLIER } from './tasks';

describe('trend', () => {
  it('covers 28 days ending today, with gaps as null', () => {
    const s = applyCheckin(createInitialState(), '2026-11-27', 40);
    const days = getTrend(s, '2026-11-27');
    expect(days).toHaveLength(TREND_DAYS);
    expect(days[0].dateKey).toBe('2026-10-31');
    expect(days[27]).toEqual({ dateKey: '2026-11-27', battery: 40, tasks: 0, xp: 0 });
    expect(days[26].battery).toBeNull();
  });

  it('counts tasks and XP per day, doubling the week task', () => {
    let s = applyCheckin(createInitialState(), '2026-11-27', 40);
    s = completeTask(s, '2026-11-27', 'r_walk'); // 5 XP
    s = { ...s, weekly: { '2026-11-23': 'l3_question' } };
    s = completeTask(s, '2026-11-27', 'l3_question', { multiplier: WEEKLY_MULTIPLIER }); // 15 × 2
    const today = getTrend(s, '2026-11-27').at(-1)!;
    expect(today.tasks).toBe(2);
    expect(today.xp).toBe(5 + 30);
  });

  it('summarizes the halves, totals and best day', () => {
    const s = buildDemoState('2026-11-27', 1);
    const sum = summarizeTrend(getTrend(s, '2026-11-27'));
    expect(sum.checkins).toBe(21);
    expect(sum.avgLast!).toBeGreaterThan(sum.avgFirst!);
    expect(sum.change).toBe(sum.avgLast! - sum.avgFirst!);
    expect(sum.tasks).toBeGreaterThan(10);
    expect(sum.xp).toBeGreaterThan(0);
    expect(sum.bestDay).not.toBeNull();
  });

  it('handles an empty period', () => {
    expect(summarizeTrend(getTrend(createInitialState(), '2026-11-27'))).toEqual({
      checkins: 0, avgFirst: null, avgLast: null, change: null, tasks: 0, xp: 0, bestDay: null,
    });
  });
});
