// src/domain/ladder.test.ts
import { describe, expect, it } from 'vitest';
import { buildAscentPlan, LADDER, plannedWeeks } from './ladder';
import { applyCheckin, createInitialState, unlockLevel } from './progress';
import { parseState } from './storage';

const TODAY = '2026-11-27';

describe('ladder', () => {
  it('covers all 8 levels with rising daily time and a cap at the top', () => {
    expect(LADDER.map((s) => s.level)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(LADDER.map((s) => s.dailyMinutes)).toEqual([5, 15, 15, 30, 30, 60, 180, 180]);
    for (let i = 1; i < LADDER.length; i += 1) expect(LADDER[i].dailyMinutes).toBeGreaterThanOrEqual(LADDER[i - 1].dailyMinutes);
    expect(LADDER[7].isCap).toBe(true);
    expect(LADDER[0].weeks).toBeNull();
    expect(LADDER[1].weeks).toBeNull();
  });

  it('dates each timed level back to back from today', () => {
    const rows = buildAscentPlan(3, TODAY);
    expect(rows.slice(0, 3).every((r) => r.status === 'done')).toBe(true);
    expect(rows[3]).toMatchObject({ status: 'current', startKey: '2026-11-27', endKey: '2026-12-10' });
    expect(rows[4]).toMatchObject({ status: 'upcoming', startKey: '2026-12-11', endKey: '2026-12-31' });
    expect(rows[5]).toMatchObject({ startKey: '2027-01-01', endKey: '2027-01-28' });
    expect(rows[6]).toMatchObject({ startKey: '2027-01-29', endKey: '2027-02-25' });
    expect(rows[7]).toMatchObject({ status: 'upcoming', startKey: null, endKey: null });
    expect(plannedWeeks(rows)).toBe(2 + 3 + 4 + 4);
  });

  it('puts no dates on anything while in the support phase', () => {
    const rows = buildAscentPlan(1, TODAY);
    expect(rows.every((r) => r.startKey === null)).toBe(true);
    expect(plannedWeeks(rows)).toBe(0);
  });

  it('has nothing left to date at the top', () => {
    const rows = buildAscentPlan(7, TODAY);
    expect(rows[7].status).toBe('current');
    expect(plannedWeeks(rows)).toBe(0);
  });
});

describe('unlocked level', () => {
  it('only ever goes up and stays within 0–7', () => {
    let s = createInitialState();
    s = unlockLevel(s, 4);
    expect(s.unlockedLevel).toBe(4);
    expect(unlockLevel(s, 2).unlockedLevel).toBe(4);
    expect(unlockLevel(s, 99).unlockedLevel).toBe(7);
  });

  it('survives storage parsing and rejects junk', () => {
    const s = unlockLevel(applyCheckin(createInitialState(), TODAY, 40), 4);
    expect(parseState(JSON.parse(JSON.stringify(s))).unlockedLevel).toBe(4);
    expect(parseState({ ...s, unlockedLevel: 50 }).unlockedLevel).toBe(7);
    expect(parseState({ ...s, unlockedLevel: 'x' }).unlockedLevel).toBe(0);
  });
});
