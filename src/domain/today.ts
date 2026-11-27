// src/domain/today.ts
// One place that decides what today looks like: the day's task, recharge step,
// stretch task, the week's task and the level task. The UI renders this plan and
// every state change records it, so the task board always matches the screen.
import { getLevelProgress, pickStretchTask, type LevelProgress } from './levelUp';
import { getLevel, needsSupport, type Level } from './levels';
import {
  customTasksAsTasks,
  getRecentTaskIds,
  recordAssigned,
  setPickTask,
  setWeeklyTask,
  weekStartKey,
  type AssignedKind,
  type ProgressState,
} from './progress';
import { findTask, getLevelTask, NO_REPEAT_DAYS, pickCommunityTask, pickDailyTasks, pickWeeklyTask, type DailyTasks, type Task } from './tasks';

export interface TodayPlan {
  level: Level;
  support: boolean;
  daily: DailyTasks | null;
  progress: LevelProgress | null;
  stretch: Task | null;
  weekKey: string;
  weekly: Task | null;
  /** Community pick of the week (accepted community task), never at L0–L1. */
  pick: Task | null;
  levelTask: Task | null;
}

export const planToday = (state: ProgressState, todayKey: string): TodayPlan | null => {
  const value = state.checkins[todayKey];
  if (typeof value !== 'number') return null;
  const level = getLevel(value);
  const support = needsSupport(value);
  const custom = customTasksAsTasks(state);
  const recent = getRecentTaskIds(state, todayKey, NO_REPEAT_DAYS);
  const weekKey = weekStartKey(todayKey);
  // The community pick is chosen first and holds for the week; the day's task steps around it.
  const storedPick = state.picks[weekKey];
  const pick = support ? null : storedPick ? (findTask(storedPick, custom) ?? null) : pickCommunityTask(level.id, weekKey);
  const daily = support ? null : pickDailyTasks(level.id, todayKey, pick ? new Set([...recent, pick.id]) : recent, custom);
  const progress = !support && level.id >= 2 ? getLevelProgress(state, level.id, todayKey) : null;
  const stretch = progress?.ready ? pickStretchTask(level.id, todayKey, daily?.main.id, recent) : null;
  const storedWeekly = state.weekly[weekKey];
  const weekly = support
    ? null
    : storedWeekly
      ? (findTask(storedWeekly, custom) ?? null)
      : pickWeeklyTask(level.id, weekKey, [daily?.main.id, pick?.id].filter((id): id is string => Boolean(id)), custom);
  const levelTask = !support && level.id >= 2 ? getLevelTask(level.id) : null;
  return { level, support, daily, progress, stretch, weekKey, weekly, pick, levelTask };
};

/** Records today's plan in the state (assignment log + the week's task). Returns the same object when nothing changed. */
export const syncToday = (state: ProgressState, todayKey: string): ProgressState => {
  const plan = planToday(state, todayKey);
  if (!plan || plan.support || !plan.daily) return state;
  const entries: Array<{ kind: AssignedKind; id: string }> = [
    { kind: 'daily', id: plan.daily.main.id },
    { kind: 'recharge', id: plan.daily.recharge.id },
  ];
  if (plan.stretch) entries.push({ kind: 'stretch', id: plan.stretch.id });
  let next = recordAssigned(state, todayKey, entries);
  if (plan.weekly && !next.weekly[plan.weekKey]) next = setWeeklyTask(next, plan.weekKey, plan.weekly.id);
  if (plan.pick && !next.picks[plan.weekKey]) next = setPickTask(next, plan.weekKey, plan.pick.id);
  return next;
};
