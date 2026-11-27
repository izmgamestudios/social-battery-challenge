// src/domain/growth.test.ts
import { describe, expect, it } from 'vitest';
import { getLevelEntryDate, getLevelProgressReport, LEVEL_GROWTH, positionInLevel } from './growth';
import { addDays, applyCheckin, completeTask, createInitialState, recordAssigned } from './progress';

describe('growth targets', () => {
  it('derives days, points and per-day pace from the ladder', () => {
    const l2 = LEVEL_GROWTH[2];
    expect(l2).toMatchObject({ days: 14, points: 15, pointsPerDay: 1.07, weekTargets: [50, 100], taskTarget: 60 });
    expect(LEVEL_GROWTH[4]).toMatchObject({ days: 21, points: 20, weekTargets: [33, 67, 100] });
    expect(LEVEL_GROWTH[7].days).toBeNull();
    expect(LEVEL_GROWTH[0].days).toBeNull();
  });

  it('places a battery value inside its level', () => {
    expect(positionInLevel(30, 3)).toBe(0);
    expect(positionInLevel(40, 3)).toBe(50);
    expect(positionInLevel(49, 3)).toBe(95);
    expect(positionInLevel(10, 3)).toBe(0);
    expect(positionInLevel(100, 7)).toBe(100);
  });

  it('finds the start of the current run at a level', () => {
    let s = createInitialState();
    s = applyCheckin(s, '2026-11-20', 20); // L2
    s = applyCheckin(s, '2026-11-22', 35); // L3
    s = applyCheckin(s, '2026-11-25', 40); // L3
    expect(getLevelEntryDate(s, 3, '2026-11-27')).toBe('2026-11-22');
    expect(getLevelEntryDate(s, 2, '2026-11-27')).toBeNull();
  });

  it('reports day, expected vs actual, status and task rate', () => {
    let s = createInitialState();
    const start = '2026-11-14';
    for (let i = 0; i < 14; i += 1) {
      const d = addDays(start, i);
      s = applyCheckin(s, d, 31 + i); // L3: 30–50
      s = recordAssigned(s, d, [{ kind: 'daily', id: 'l3_question' }]);
      if (i % 2 === 0) s = completeTask(s, d, 'l3_question');
    }
    const r = getLevelProgressReport(s, 3, '2026-11-27')!;
    expect(r.day).toBe(14);
    expect(r.totalDays).toBe(14);
    expect(r.expected).toBe(100);
    expect(r.actual).toBe(70); // 44 → (44-30)/20
    expect(r.status).toBe('behind');
    expect(r.taskRate).toBe(50);
    expect(r.series).toHaveLength(14);

    const mid = getLevelProgressReport(s, 3, '2026-11-20')!;
    expect(mid.day).toBe(7);
    expect(mid.expected).toBe(50);
    expect(mid.actual).toBe(35);
    expect(mid.status).toBe('on_track');
  });

  it('keeps the chart going when someone stays longer than planned', () => {
    let s = createInitialState();
    for (let i = 0; i < 20; i += 1) s = applyCheckin(s, addDays('2026-11-01', i), 20);
    const r = getLevelProgressReport(s, 2, '2026-11-20')!;
    expect(r.day).toBe(20);
    expect(r.series).toHaveLength(20);
    expect(r.series[19].expected).toBe(100);
  });
});
