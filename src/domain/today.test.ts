// src/domain/today.test.ts
import { describe, expect, it } from 'vitest';
import { planToday, syncToday } from './today';
import { applyCheckin, createInitialState } from './progress';

const TODAY = '2026-11-27';

describe("today's plan", () => {
  it('is empty before a check-in and in the support phase', () => {
    expect(planToday(createInitialState(), TODAY)).toBeNull();
    const low = planToday(applyCheckin(createInitialState(), TODAY, 8), TODAY)!;
    expect(low.support).toBe(true);
    expect(low.daily).toBeNull();
    expect(low.weekly).toBeNull();
    expect(low.levelTask).toBeNull();
  });

  it('has a day task, recharge step, week task and level task at L3', () => {
    const p = planToday(applyCheckin(createInitialState(), TODAY, 40), TODAY)!;
    expect(p.daily?.main.levels).toContain(3);
    expect(p.weekly?.levels).toContain(3);
    expect(['voice', 'camera', 'broadcast', 'stage']).toContain(p.weekly?.type);
    expect(p.weekly?.id).not.toBe(p.daily?.main.id);
    expect(p.levelTask?.id).toBe('lv3_speak3');
  });

  it('records the plan once and keeps the week task stable', () => {
    const s0 = applyCheckin(createInitialState(), TODAY, 40);
    const s1 = syncToday(s0, TODAY);
    expect(s1.assigned[TODAY]).toHaveLength(2);
    expect(s1.weekly['2026-11-23']).toBeDefined();
    expect(syncToday(s1, TODAY)).toBe(s1);
    const s2 = syncToday(applyCheckin(s1, TODAY, 60), TODAY);
    expect(s2.weekly['2026-11-23']).toBe(s1.weekly['2026-11-23']);
  });

  it('records nothing in the support phase', () => {
    const s = applyCheckin(createInitialState(), TODAY, 5);
    expect(syncToday(s, TODAY)).toBe(s);
  });
});
