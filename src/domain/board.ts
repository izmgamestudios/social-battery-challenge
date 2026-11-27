// src/domain/board.ts
import { getLevel, type LevelId } from './levels';
import {
  addDays,
  isDateKey,
  isDoneInWeek,
  isTaskCancelled,
  isTaskDone,
  weekStartKey,
  type ProgressState,
} from './progress';
import { findTask, getLevelTask, LEVEL_TASKS, taskXp, WEEKLY_MULTIPLIER, type Task } from './tasks';

export type BoardStatus = 'done' | 'todo' | 'cancelled' | 'missed';
export type BoardKind = 'daily' | 'recharge' | 'stretch' | 'weekly' | 'pick' | 'level';

export const BOARD_STATUSES: readonly BoardStatus[] = ['done', 'todo', 'cancelled', 'missed'];
export const BOARD_KINDS: readonly BoardKind[] = ['daily', 'recharge', 'stretch', 'weekly', 'pick', 'level'];

export interface BoardEntry {
  key: string;
  kind: BoardKind;
  task: Task;
  /** Day for daily/recharge/stretch, Monday for weekly, completion day or today for level tasks. */
  dateKey: string;
  level: LevelId | null;
  status: BoardStatus;
  xp: number;
}

const ASSIGNED_RE = /^(daily|recharge|stretch):(.+)$/;

const levelOn = (state: ProgressState, dateKey: string): LevelId | null => {
  const value = state.checkins[dateKey];
  return typeof value === 'number' ? getLevel(value).id : null;
};

/**
 * Every task the person has been given, with its status:
 * done, cancelled, still to do (today / this week / current level) or missed (past, not done).
 */
export const buildBoard = (
  state: ProgressState,
  todayKey: string,
  currentLevel: LevelId | null,
  custom: readonly Task[] = [],
): BoardEntry[] => {
  const entries: BoardEntry[] = [];

  for (const [dateKey, list] of Object.entries(state.assigned)) {
    if (!isDateKey(dateKey)) continue;
    for (const raw of list) {
      const m = ASSIGNED_RE.exec(raw);
      if (!m) continue;
      const task = findTask(m[2], custom);
      if (!task) continue;
      const status: BoardStatus = isTaskDone(state, dateKey, task.id)
        ? 'done'
        : isTaskCancelled(state, dateKey, task.id)
          ? 'cancelled'
          : dateKey >= todayKey
            ? 'todo'
            : 'missed';
      entries.push({ key: `${dateKey}:${raw}`, kind: m[1] as BoardKind, task, dateKey, level: levelOn(state, dateKey), status, xp: taskXp(task) });
    }
  }

  const thisWeek = weekStartKey(todayKey);
  const addWeekly = (source: Record<string, string>, kind: 'weekly' | 'pick', multiplier: number) => {
    for (const [weekKey, id] of Object.entries(source)) {
      const task = findTask(id, custom);
      if (!task || !isDateKey(weekKey)) continue;
      const days = Array.from({ length: 7 }, (_, i) => addDays(weekKey, i));
      const status: BoardStatus = isDoneInWeek(state, weekKey, id)
        ? 'done'
        : days.some((d) => isTaskCancelled(state, d, id))
          ? 'cancelled'
          : weekKey >= thisWeek
            ? 'todo'
            : 'missed';
      entries.push({ key: `${weekKey}:${kind}:${id}`, kind, task, dateKey: weekKey, level: (task.levels[0] ?? null) as LevelId | null, status, xp: taskXp(task) * multiplier });
    }
  };
  addWeekly(state.weekly, 'weekly', WEEKLY_MULTIPLIER);
  addWeekly(state.picks, 'pick', 1);

  const levelTasks = new Map<string, Task>();
  for (const level of state.levelTasksDone) {
    const t = getLevelTask(level as LevelId);
    if (t) levelTasks.set(t.id, t);
  }
  const current = currentLevel !== null ? getLevelTask(currentLevel) : null;
  if (current) levelTasks.set(current.id, current);
  for (const task of levelTasks.values()) {
    const level = task.levels[0] as LevelId;
    const doneDay = Object.entries(state.completed).find(([, ids]) => ids.includes(task.id))?.[0];
    const cancelledDay = Object.entries(state.cancelled).find(([, ids]) => ids.includes(task.id))?.[0];
    const status: BoardStatus = state.levelTasksDone.includes(level) ? 'done' : cancelledDay ? 'cancelled' : 'todo';
    entries.push({ key: `level:${task.id}`, kind: 'level', task, dateKey: doneDay ?? cancelledDay ?? todayKey, level, status, xp: taskXp(task) });
  }

  return entries.sort((a, b) => (a.dateKey === b.dateKey ? BOARD_KINDS.indexOf(a.kind) - BOARD_KINDS.indexOf(b.kind) : a.dateKey < b.dateKey ? 1 : -1));
};

export type StatusCounts = Record<BoardStatus, number>;

export const countByStatus = (entries: readonly BoardEntry[]): StatusCounts => {
  const counts: StatusCounts = { done: 0, todo: 0, cancelled: 0, missed: 0 };
  for (const e of entries) counts[e.status] += 1;
  return counts;
};

export interface WeekBucket extends StatusCounts {
  weekKey: string;
}

/** Status counts per ISO week for the last `weeks` weeks, oldest first. */
export const countByWeek = (entries: readonly BoardEntry[], todayKey: string, weeks = 6): WeekBucket[] => {
  const thisWeek = weekStartKey(todayKey);
  return Array.from({ length: weeks }, (_, i) => {
    const weekKey = addDays(thisWeek, -7 * (weeks - 1 - i));
    const inWeek = entries.filter((e) => weekStartKey(e.dateKey) === weekKey);
    return { weekKey, ...countByStatus(inWeek) };
  });
};

export interface BoardFilter {
  statuses: readonly BoardStatus[];
  kinds: readonly BoardKind[];
  period: 'today' | 'week' | 'all';
}

export const filterBoard = (entries: readonly BoardEntry[], filter: BoardFilter, todayKey: string): BoardEntry[] => {
  const week = weekStartKey(todayKey);
  return entries.filter((e) => {
    if (!filter.statuses.includes(e.status) || !filter.kinds.includes(e.kind)) return false;
    if (filter.period === 'today') return e.kind === 'weekly' ? e.dateKey === week : e.kind === 'level' ? e.status === 'todo' || e.dateKey === todayKey : e.dateKey === todayKey;
    if (filter.period === 'week') return weekStartKey(e.dateKey) === week || (e.kind === 'level' && e.status === 'todo');
    return true;
  });
};

/** Ids of the built-in level tasks, for quick checks in the UI. */
export const LEVEL_TASK_IDS = new Set(LEVEL_TASKS.map((t) => t.id));
