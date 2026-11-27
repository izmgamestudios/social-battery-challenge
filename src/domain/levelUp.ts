// src/domain/levelUp.ts
import type { LevelId } from './levels';
import { addDays, customTasksAsTasks, diffDays, type ProgressState } from './progress';
import { hashString, MAIN_TASKS, type Task } from './tasks';

/** Rolling window, in days including today. */
export const LEVEL_UP_WINDOW_DAYS = 7;
/** Level tasks needed inside the window to unlock a stretch task. */
export const LEVEL_UP_REQUIRED = 3;

/** Stretch tasks exist for L2–L5; L6→L7 would be "rest", which is not a step up. */
const STRETCH_LEVELS: readonly LevelId[] = [2, 3, 4, 5];

export const nextLevelOf = (level: LevelId): LevelId | null =>
  STRETCH_LEVELS.includes(level) ? ((level + 1) as LevelId) : null;

export interface LevelProgress {
  done: number;
  required: number;
  ready: boolean;
  next: LevelId | null;
}

/**
 * Counts completed main tasks offered at this level or higher during the
 * last 7 days. Recharge steps never count: resting is good, but it is not
 * the social step this rule measures.
 */
export const getLevelProgress = (state: ProgressState, level: LevelId, todayKey: string): LevelProgress => {
  const pool: readonly Task[] = [...MAIN_TASKS, ...customTasksAsTasks(state)];
  const next = nextLevelOf(level);
  const windowStart = addDays(todayKey, -(LEVEL_UP_WINDOW_DAYS - 1));
  let done = 0;

  for (const [dateKey, ids] of Object.entries(state.completed)) {
    const offset = diffDays(windowStart, dateKey);
    if (offset < 0 || offset >= LEVEL_UP_WINDOW_DAYS) continue;
    for (const id of ids) {
      const task = pool.find((t) => t.id === id);
      if (task && task.type !== 'recharge' && task.levels.some((l) => l >= level)) done += 1;
    }
  }

  return { done: Math.min(done, LEVEL_UP_REQUIRED), required: LEVEL_UP_REQUIRED, ready: next !== null && done >= LEVEL_UP_REQUIRED, next };
};

/** One deterministic task from the next level's pool, distinct from the day's main task. */
export const pickStretchTask = (
  level: LevelId,
  dateKey: string,
  excludeId?: string,
  recentIds: ReadonlySet<string> = new Set(),
): Task | null => {
  const next = nextLevelOf(level);
  if (next === null) return null;
  const pool = MAIN_TASKS.filter((t) => t.levels.includes(next) && !t.levels.includes(level) && t.id !== excludeId);
  if (pool.length === 0) return null;
  const fresh = pool.filter((t) => !recentIds.has(t.id));
  const source = fresh.length > 0 ? fresh : pool;
  return source[hashString(`${dateKey}:stretch:${level}`) % source.length];
};
