// src/domain/ladder.ts
import type { LevelId } from './levels';
import { addDays } from './progress';

export interface LadderStep {
  level: LevelId;
  /** Daily time budget for the whole challenge at this level (video + task + recharge + practice). */
  dailyMinutes: number;
  /** For L7 the minutes are a ceiling, not a target. */
  isCap: boolean;
  /** Planned stay in weeks; null = no timer (support phase, or the open-ended top). */
  weeks: number | null;
}

/** Edit this table to tune the plan; everything else derives from it. */
export const LADDER: readonly LadderStep[] = [
  { level: 0, dailyMinutes: 5, isCap: false, weeks: null },
  { level: 1, dailyMinutes: 15, isCap: false, weeks: null },
  { level: 2, dailyMinutes: 15, isCap: false, weeks: 2 },
  { level: 3, dailyMinutes: 30, isCap: false, weeks: 2 },
  { level: 4, dailyMinutes: 30, isCap: false, weeks: 3 },
  { level: 5, dailyMinutes: 60, isCap: false, weeks: 4 },
  { level: 6, dailyMinutes: 180, isCap: false, weeks: 4 },
  { level: 7, dailyMinutes: 180, isCap: true, weeks: null },
];

export const getLadderStep = (level: LevelId): LadderStep => LADDER[level];

export type PlanStatus = 'done' | 'current' | 'upcoming';

export interface PlanRow extends LadderStep {
  status: PlanStatus;
  /** null for rows without a timer, and for rows before the current one. */
  startKey: string | null;
  endKey: string | null;
}

/**
 * Builds the ascent calendar from today at the current level. Levels below
 * are "done", the current level starts today, and each later timed level
 * starts the day after the previous one ends. Untimed rows (L0–L1 support,
 * L7 balance) get no dates.
 */
export const buildAscentPlan = (current: LevelId, todayKey: string): PlanRow[] => {
  let cursor: string | null = todayKey;
  return LADDER.map((step) => {
    if (step.level < current) return { ...step, status: 'done', startKey: null, endKey: null };
    const status: PlanStatus = step.level === current ? 'current' : 'upcoming';
    if (step.weeks === null || cursor === null) {
      // Support levels have no timer, and nothing after an untimed current level can be dated.
      if (step.level === current) cursor = null;
      return { ...step, status, startKey: null, endKey: null };
    }
    const startKey: string = cursor;
    const endKey = addDays(startKey, step.weeks * 7 - 1);
    cursor = addDays(endKey, 1);
    return { ...step, status, startKey, endKey };
  });
};

/** Total planned weeks from the current level to the top. */
export const plannedWeeks = (rows: readonly PlanRow[]): number =>
  rows.filter((r) => r.status !== 'done' && r.startKey !== null).reduce((sum, r) => sum + (r.weeks ?? 0), 0);
