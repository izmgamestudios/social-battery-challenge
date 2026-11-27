// src/domain/growth.ts
import { LADDER } from './ladder';
import { getLevel, LEVELS, type LevelId } from './levels';
import { addDays, diffDays, isDateKey, type ProgressState } from './progress';

/** Within this many percentage points of the target counts as "on track". */
export const ON_TRACK_BAND = 15;

export interface LevelGrowthTarget {
  level: LevelId;
  /** Planned days at this level; null = no timer (support phase / top). */
  days: number | null;
  /** Battery points from the level's floor to the next level's floor. */
  points: number;
  pointsPerDay: number | null;
  /** Target position inside the level (0–100%) at the end of each week. */
  weekTargets: number[];
  /** Share of daily tasks to complete in this level. */
  taskTarget: number;
}

/** Daily tasks completed per level: lower levels need more practice days, higher ones more rest. */
const TASK_TARGET: Record<LevelId, number> = { 0: 0, 1: 0, 2: 60, 3: 70, 4: 70, 5: 75, 6: 70, 7: 60 };

export const LEVEL_GROWTH: readonly LevelGrowthTarget[] = LADDER.map((step) => {
  const lv = LEVELS[step.level];
  const points = Math.min(lv.max, 100) - lv.min;
  const days = step.weeks === null ? null : step.weeks * 7;
  return {
    level: step.level,
    days,
    points,
    pointsPerDay: days === null ? null : Math.round((points / days) * 100) / 100,
    weekTargets: step.weeks === null ? [] : Array.from({ length: step.weeks }, (_, i) => Math.round(((i + 1) / step.weeks!) * 100)),
    taskTarget: TASK_TARGET[step.level],
  };
});

/** Position of a battery value inside its level, 0–100%. */
export const positionInLevel = (battery: number, level: LevelId): number => {
  const lv = LEVELS[level];
  const top = Math.min(lv.max, 100);
  const pct = ((battery - lv.min) / (top - lv.min)) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
};

/**
 * The day the current run at `level` started: the earliest check-in of the
 * uninterrupted run of check-ins at this level that ends at the latest one.
 */
export const getLevelEntryDate = (state: ProgressState, level: LevelId, todayKey: string): string | null => {
  const keys = Object.keys(state.checkins)
    .filter((k) => isDateKey(k) && k <= todayKey)
    .sort()
    .reverse();
  let entry: string | null = null;
  for (const key of keys) {
    if (getLevel(state.checkins[key]).id !== level) break;
    entry = key;
  }
  return entry;
};

export type GrowthStatus = 'ahead' | 'on_track' | 'behind' | 'untimed';

export interface GrowthPoint {
  day: number;
  dateKey: string;
  expected: number;
  actual: number | null;
}

export interface LevelProgressReport {
  level: LevelId;
  entryKey: string;
  day: number;
  totalDays: number | null;
  expected: number;
  actual: number;
  status: GrowthStatus;
  series: GrowthPoint[];
  /** Done daily tasks / assigned daily tasks in this run, 0–100. */
  taskRate: number;
  taskTarget: number;
}

export const getLevelProgressReport = (
  state: ProgressState,
  level: LevelId,
  todayKey: string,
): LevelProgressReport | null => {
  const entryKey = getLevelEntryDate(state, level, todayKey);
  if (entryKey === null) return null;
  const target = LEVEL_GROWTH[level];
  const day = diffDays(entryKey, todayKey) + 1;
  const total = target.days;
  const span = Math.max(total ?? 0, day);
  const expectedAt = (d: number) => (total === null ? 0 : Math.min(100, Math.round((d / total) * 100)));

  const series: GrowthPoint[] = Array.from({ length: span }, (_, i) => {
    const dateKey = addDays(entryKey, i);
    const value = state.checkins[dateKey];
    const inRange = dateKey <= todayKey && typeof value === 'number';
    return {
      day: i + 1,
      dateKey,
      expected: expectedAt(i + 1),
      actual: inRange ? positionInLevel(value, level) : null,
    };
  });

  const latest = [...series].reverse().find((p) => p.actual !== null);
  const actual = latest?.actual ?? 0;
  const expected = expectedAt(day);
  let status: GrowthStatus = 'untimed';
  if (total !== null) {
    if (actual > expected + ON_TRACK_BAND) status = 'ahead';
    else if (actual < expected - ON_TRACK_BAND) status = 'behind';
    else status = 'on_track';
  }

  let assigned = 0;
  let done = 0;
  for (let i = 0; i < day; i += 1) {
    const dateKey = addDays(entryKey, i);
    for (const entry of state.assigned[dateKey] ?? []) {
      if (!entry.startsWith('daily:')) continue;
      assigned += 1;
      if ((state.completed[dateKey] ?? []).includes(entry.slice('daily:'.length))) done += 1;
    }
  }

  return {
    level,
    entryKey,
    day,
    totalDays: total,
    expected,
    actual,
    status,
    series,
    taskRate: assigned === 0 ? 0 : Math.round((done / assigned) * 100),
    taskTarget: target.taskTarget,
  };
};
