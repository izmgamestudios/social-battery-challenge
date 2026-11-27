// src/domain/progress.test.ts
import { describe, expect, it } from 'vitest';
import {
  addDays,
  applyCheckin,
  completeTask,
  computeBadges,
  createInitialState,
  diffDays,
  getJourney,
  getRecentCheckins,
  toDateKey,
  weekStartKey,
} from './progress';

const checkinDays = (days: string[], value = 40) =>
  days.reduce((s, d) => applyCheckin(s, d, value), createInitialState());

describe('date helpers', () => {
  it('formats local dates and does arithmetic across month and year ends', () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(diffDays('2026-02-27', '2026-03-01')).toBe(2);
    expect(diffDays('2026-03-28', '2026-03-30')).toBe(2); // DST weekend in Europe
  });

  it('finds the Monday of the week', () => {
    expect(weekStartKey('2026-11-27')).toBe('2026-11-23'); // Friday
    expect(weekStartKey('2026-11-29')).toBe('2026-11-23'); // Sunday
    expect(weekStartKey('2026-11-30')).toBe('2026-11-30'); // Monday
  });
});

describe('streak', () => {
  it('starts at 1 and grows on consecutive days', () => {
    const s = checkinDays(['2026-11-23', '2026-11-24', '2026-11-25']);
    expect(s.streak).toBe(3);
    expect(s.bestStreak).toBe(3);
  });

  it('does not double count re-check-ins on the same day', () => {
    const s = checkinDays(['2026-11-23', '2026-11-23', '2026-11-23']);
    expect(s.streak).toBe(1);
  });

  it('forgives one missed day per week', () => {
    const s = checkinDays(['2026-11-23', '2026-11-25']);
    expect(s.streak).toBe(2);
    expect(s.freezeWeek).toBe('2026-11-23');
  });

  it('resets on a second missed day in the same week', () => {
    const s = checkinDays(['2026-11-23', '2026-11-25', '2026-11-27']);
    expect(s.streak).toBe(1);
    expect(s.bestStreak).toBe(2);
  });

  it('allows a new freeze in the next week', () => {
    const s = checkinDays(['2026-11-23', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-02']);
    expect(s.streak).toBe(8);
  });

  it('resets after a gap of two or more days', () => {
    expect(checkinDays(['2026-11-23', '2026-11-26']).streak).toBe(1);
  });

  it('ignores back-filled earlier days for the streak but stores the value', () => {
    const s = applyCheckin(checkinDays(['2026-11-25']), '2026-11-20', 70);
    expect(s.streak).toBe(1);
    expect(s.lastCheckin).toBe('2026-11-25');
    expect(s.checkins['2026-11-20']).toBe(70);
  });
});

describe('tasks and badges', () => {
  it('adds XP once per task per day', () => {
    let s = createInitialState();
    s = completeTask(s, '2026-11-27', 'l3_voicenote');
    s = completeTask(s, '2026-11-27', 'l3_voicenote');
    expect(s.xp).toBe(15);
    s = completeTask(s, '2026-11-28', 'l3_voicenote');
    expect(s.xp).toBe(30);
  });

  it('ignores unknown task ids', () => {
    expect(completeTask(createInitialState(), '2026-11-27', 'nope').xp).toBe(0);
  });

  it('awards badges from completed task types and streak', () => {
    let s = createInitialState();
    expect(computeBadges(s)).toEqual([]);
    s = completeTask(s, '2026-11-27', 'l2_eye');
    s = completeTask(s, '2026-11-27', 'l4_selfie');
    expect(computeBadges(s)).toEqual(['first_step', 'camera']);
    const days = Array.from({ length: 7 }, (_, i) => addDays('2026-11-23', i));
    s = days.reduce((acc, d) => applyCheckin(acc, d, 50), s);
    for (const d of days.slice(0, 5)) s = completeTask(s, d, 'r_walk');
    expect(computeBadges(s)).toEqual(['first_step', 'camera', 'streak7', 'recharge5']);
  });
});

describe('journey and history', () => {
  it('summarises first and latest check-in', () => {
    let s = applyCheckin(createInitialState(), '2026-11-21', 30);
    s = applyCheckin(s, '2026-11-27', 55);
    expect(getJourney(s)).toEqual({ from: 30, to: 55, days: 7 });
    expect(getJourney(createInitialState())).toBeNull();
  });

  it('returns 7 days ending today with gaps as null', () => {
    const s = applyCheckin(createInitialState(), '2026-11-25', 60);
    const points = getRecentCheckins(s, '2026-11-27');
    expect(points.map((p) => p.dateKey)).toEqual([
      '2026-11-21', '2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27',
    ]);
    expect(points[4].value).toBe(60);
    expect(points[6].value).toBeNull();
  });
});
