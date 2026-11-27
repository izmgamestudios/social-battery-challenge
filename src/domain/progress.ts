// src/domain/progress.ts
import { clampBattery } from './levels';
import { customToTask, type CustomTask } from './customTasks';
import { findTask, LEVEL_TASKS, taskXp, type Task, type TaskType } from './tasks';

export interface ProgressState {
  version: 1;
  /** dateKey (YYYY-MM-DD, local time) → battery percent */
  checkins: Record<string, number>;
  /** dateKey → completed task ids */
  completed: Record<string, string[]>;
  xp: number;
  streak: number;
  bestStreak: number;
  lastCheckin: string | null;
  /** Monday dateKey of the week in which the weekly streak freeze was used. */
  freezeWeek: string | null;
  /** dateKeys on which a stretch (next-level) task was completed. */
  stretchDone: string[];
  /** Highest level unlocked by completing stretch tasks (0–7). */
  unlockedLevel: number;
  /** The user's own tasks, kept on this device only. */
  customTasks: CustomTask[];
  /** dateKey → task ids the person chose to cancel that day (no XP, no penalty). */
  cancelled: Record<string, string[]>;
  /** dateKey → tasks shown that day, as `<kind>:<id>` (daily, recharge, stretch). */
  assigned: Record<string, string[]>;
  /** Monday dateKey → the week's task id. */
  weekly: Record<string, string>;
  /** Monday dateKey → the community pick shown that week. */
  picks: Record<string, string>;
  /** Levels whose level task is done. */
  levelTasksDone: number[];
  /** Monday dateKey → that week's self-test answers and suggested battery. */
  selfTests: Record<string, { answers: number[]; suggested: number }>;
  /** Epoch ms of the last change; picks the newer copy between cookie and local storage. */
  savedAt: number;
}

export type AssignedKind = 'daily' | 'recharge' | 'stretch';
export const ASSIGNED_KINDS: readonly AssignedKind[] = ['daily', 'recharge', 'stretch'];

export const createInitialState = (): ProgressState => ({
  version: 1,
  checkins: {},
  completed: {},
  xp: 0,
  streak: 0,
  bestStreak: 0,
  lastCheckin: null,
  freezeWeek: null,
  stretchDone: [],
  unlockedLevel: 0,
  customTasks: [],
  cancelled: {},
  assigned: {},
  weekly: {},
  picks: {},
  levelTasksDone: [],
  selfTests: {},
  savedAt: 0,
});

export const customTasksAsTasks = (state: ProgressState): Task[] => state.customTasks.map(customToTask);

export const addCustomTask = (state: ProgressState, task: CustomTask): ProgressState => ({
  ...state,
  customTasks: [...state.customTasks, task],
});

/** Removes a custom task. Its past completions and XP stay: history is not rewritten. */
export const removeCustomTask = (state: ProgressState, id: string): ProgressState => ({
  ...state,
  customTasks: state.customTasks.filter((t) => t.id !== id),
});

const pad = (n: number): string => String(n).padStart(2, '0');

/** Local calendar date, so "today" matches the user's own day. */
export const toDateKey = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export const isDateKey = (value: string): boolean => DATE_KEY_RE.test(value);

const keyToUtcMs = (key: string): number => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

const utcMsToKey = (ms: number): string => {
  const date = new Date(ms);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
};

const DAY_MS = 86_400_000;

/** Whole days from `from` to `to` (positive when `to` is later). */
export const diffDays = (from: string, to: string): number =>
  Math.round((keyToUtcMs(to) - keyToUtcMs(from)) / DAY_MS);

export const addDays = (key: string, days: number): string => utcMsToKey(keyToUtcMs(key) + days * DAY_MS);

/** Monday of the ISO week containing `key`. */
export const weekStartKey = (key: string): string => {
  const weekday = new Date(keyToUtcMs(key)).getUTCDay(); // 0 = Sunday
  const offset = (weekday + 6) % 7;
  return addDays(key, -offset);
};

export const applyCheckin = (state: ProgressState, dateKey: string, battery: number): ProgressState => {
  const value = clampBattery(battery);
  const checkins = { ...state.checkins, [dateKey]: value };

  if (state.lastCheckin === dateKey) {
    return { ...state, checkins };
  }

  let { streak, freezeWeek, lastCheckin } = state;

  if (lastCheckin === null) {
    streak = 1;
    lastCheckin = dateKey;
  } else {
    const gap = diffDays(lastCheckin, dateKey);
    if (gap < 0) {
      // Back-filling an earlier day never changes the streak.
      return { ...state, checkins };
    }
    const week = weekStartKey(dateKey);
    if (gap === 1) {
      streak += 1;
    } else if (gap === 2 && freezeWeek !== week) {
      // One missed day per week is forgiven: "recharge mode", not failure.
      streak += 1;
      freezeWeek = week;
    } else {
      streak = 1;
    }
    lastCheckin = dateKey;
  }

  return {
    ...state,
    checkins,
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    lastCheckin,
    freezeWeek,
  };
};

export const isTaskDone = (state: ProgressState, dateKey: string, taskId: string): boolean =>
  (state.completed[dateKey] ?? []).includes(taskId);

const withoutCancel = (cancelled: Record<string, string[]>, dateKey: string, taskId: string): Record<string, string[]> => {
  const next = { ...cancelled };
  const rest = (next[dateKey] ?? []).filter((id) => id !== taskId);
  if (rest.length > 0) next[dateKey] = rest;
  else delete next[dateKey];
  return next;
};

export const isTaskCancelled = (state: ProgressState, dateKey: string, taskId: string): boolean =>
  (state.cancelled[dateKey] ?? []).includes(taskId);

export const completeTask = (
  state: ProgressState,
  dateKey: string,
  taskId: string,
  options: { stretch?: boolean; multiplier?: number } = {},
): ProgressState => {
  const task = findTask(taskId, customTasksAsTasks(state));
  if (!task || isTaskDone(state, dateKey, taskId)) return state;
  const isLevelTask = LEVEL_TASKS.some((t) => t.id === taskId);
  const levelOfTask = task.levels[0];
  return {
    ...state,
    completed: { ...state.completed, [dateKey]: [...(state.completed[dateKey] ?? []), taskId] },
    // Finishing a task you had cancelled simply un-cancels it.
    cancelled: isTaskCancelled(state, dateKey, taskId) ? withoutCancel(state.cancelled, dateKey, taskId) : state.cancelled,
    xp: state.xp + Math.round(taskXp(task) * (options.multiplier ?? 1)),
    stretchDone:
      options.stretch && !state.stretchDone.includes(dateKey) ? [...state.stretchDone, dateKey] : state.stretchDone,
    levelTasksDone:
      isLevelTask && levelOfTask !== undefined && !state.levelTasksDone.includes(levelOfTask)
        ? [...state.levelTasksDone, levelOfTask].sort((a, b) => a - b)
        : state.levelTasksDone,
  };
};

/** Cancels a task for a day, or restores it. Done tasks can't be cancelled. */
export const toggleCancel = (state: ProgressState, dateKey: string, taskId: string): ProgressState => {
  if (isTaskDone(state, dateKey, taskId)) return state;
  const current = state.cancelled[dateKey] ?? [];
  const next = current.includes(taskId) ? current.filter((id) => id !== taskId) : [...current, taskId];
  const cancelled = { ...state.cancelled };
  if (next.length > 0) cancelled[dateKey] = next;
  else delete cancelled[dateKey];
  return { ...state, cancelled };
};

/**
 * Records what was shown on a day. A new entry of the same kind replaces an
 * earlier one that was neither done nor cancelled (e.g. the person changed
 * their battery and got a different level's task).
 */
export const recordAssigned = (
  state: ProgressState,
  dateKey: string,
  entries: ReadonlyArray<{ kind: AssignedKind; id: string }>,
): ProgressState => {
  const done = new Set([...(state.completed[dateKey] ?? []), ...(state.cancelled[dateKey] ?? [])]);
  let list = [...(state.assigned[dateKey] ?? [])];
  let changed = false;
  for (const { kind, id } of entries) {
    const key = `${kind}:${id}`;
    if (list.includes(key)) continue;
    list = list.filter((k) => !(k.startsWith(`${kind}:`) && !done.has(k.slice(kind.length + 1))));
    list.push(key);
    changed = true;
  }
  return changed ? { ...state, assigned: { ...state.assigned, [dateKey]: list } } : state;
};

export const setWeeklyTask = (state: ProgressState, weekKey: string, taskId: string): ProgressState =>
  state.weekly[weekKey] ? state : { ...state, weekly: { ...state.weekly, [weekKey]: taskId } };

export const setPickTask = (state: ProgressState, weekKey: string, taskId: string): ProgressState =>
  state.picks[weekKey] ? state : { ...state, picks: { ...state.picks, [weekKey]: taskId } };

/** True if the task was completed on any day of the week starting at `weekKey`. */
export const isDoneInWeek = (state: ProgressState, weekKey: string, taskId: string): boolean =>
  Array.from({ length: 7 }, (_, i) => addDays(weekKey, i)).some((d) => isTaskDone(state, d, taskId));

/** Unlocks a level permanently; never lowers what was already unlocked. */
export const unlockLevel = (state: ProgressState, level: number): ProgressState =>
  level > state.unlockedLevel ? { ...state, unlockedLevel: Math.min(7, Math.max(0, Math.floor(level))) } : state;

export type BadgeId = 'first_step' | 'voice' | 'camera' | 'broadcast' | 'streak7' | 'recharge5' | 'stretch';

export const BADGE_ORDER: readonly BadgeId[] = ['first_step', 'voice', 'camera', 'broadcast', 'streak7', 'recharge5', 'stretch'];

export const computeBadges = (state: ProgressState): BadgeId[] => {
  const custom = customTasksAsTasks(state);
  const completedIds = Object.values(state.completed).flat();
  const types: TaskType[] = completedIds
    .map((id) => findTask(id, custom)?.type)
    .filter((t): t is TaskType => t !== undefined);

  const earned = new Set<BadgeId>();
  if (types.length > 0) earned.add('first_step');
  if (types.includes('voice')) earned.add('voice');
  if (types.includes('camera')) earned.add('camera');
  if (types.includes('broadcast') || types.includes('stage')) earned.add('broadcast');
  if (state.bestStreak >= 7) earned.add('streak7');
  if (types.filter((t) => t === 'recharge').length >= 5) earned.add('recharge5');
  if (state.stretchDone.length > 0) earned.add('stretch');
  return BADGE_ORDER.filter((b) => earned.has(b));
};

export interface Journey {
  from: number;
  to: number;
  days: number;
}

/** First and latest check-in, for the share card. */
export const getJourney = (state: ProgressState): Journey | null => {
  const keys = Object.keys(state.checkins).filter(isDateKey).sort();
  if (keys.length === 0) return null;
  const first = keys[0];
  const last = keys[keys.length - 1];
  return { from: state.checkins[first], to: state.checkins[last], days: diffDays(first, last) + 1 };
};

export interface DayPoint {
  dateKey: string;
  value: number | null;
}

export const getRecentCheckins = (state: ProgressState, todayKey: string, days = 7): DayPoint[] =>
  Array.from({ length: days }, (_, i) => {
    const dateKey = addDays(todayKey, i - (days - 1));
    const value = state.checkins[dateKey];
    return { dateKey, value: typeof value === 'number' ? value : null };
  });

/** Task ids completed in the `days` days before today (today excluded). */
export const getRecentTaskIds = (state: ProgressState, todayKey: string, days: number): Set<string> => {
  const ids = new Set<string>();
  for (let i = 1; i <= days; i += 1) {
    for (const id of state.completed[addDays(todayKey, -i)] ?? []) ids.add(id);
  }
  return ids;
};
