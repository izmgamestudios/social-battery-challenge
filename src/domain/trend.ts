// src/domain/trend.ts
import { addDays, weekStartKey, type ProgressState } from './progress';
import { findTask, taskXp, WEEKLY_MULTIPLIER, type Task } from './tasks';

export const TREND_DAYS = 28;

export interface TrendDay {
  dateKey: string;
  battery: number | null;
  /** Tasks marked done that day. */
  tasks: number;
  /** XP from those tasks (the week's task counts double). */
  xp: number;
}

export interface TrendSummary {
  checkins: number;
  /** Average battery in the first and second half of the period (null without check-ins). */
  avgFirst: number | null;
  avgLast: number | null;
  /** avgLast − avgFirst, rounded. */
  change: number | null;
  tasks: number;
  xp: number;
  /** Day with the most tasks done (null when nothing was done). */
  bestDay: string | null;
}

/** The last `days` days, oldest first, ending today. */
export const getTrend = (state: ProgressState, todayKey: string, days = TREND_DAYS, custom: readonly Task[] = []): TrendDay[] =>
  Array.from({ length: days }, (_, i) => {
    const dateKey = addDays(todayKey, i - (days - 1));
    const value = state.checkins[dateKey];
    const ids = state.completed[dateKey] ?? [];
    let xp = 0;
    for (const id of ids) {
      const task = findTask(id, custom);
      if (!task) continue;
      xp += taskXp(task) * (state.weekly[weekStartKey(dateKey)] === id ? WEEKLY_MULTIPLIER : 1);
    }
    return { dateKey, battery: typeof value === 'number' ? value : null, tasks: ids.length, xp };
  });

const mean = (values: number[]): number | null =>
  values.length === 0 ? null : Math.round(values.reduce((a, b) => a + b, 0) / values.length);

export const summarizeTrend = (days: readonly TrendDay[]): TrendSummary => {
  const half = Math.floor(days.length / 2);
  const batteries = (list: readonly TrendDay[]) => list.flatMap((d) => (d.battery === null ? [] : [d.battery]));
  const avgFirst = mean(batteries(days.slice(0, half)));
  const avgLast = mean(batteries(days.slice(half)));
  let bestDay: string | null = null;
  let best = 0;
  for (const d of days) {
    if (d.tasks > best) {
      best = d.tasks;
      bestDay = d.dateKey;
    }
  }
  return {
    checkins: batteries(days).length,
    avgFirst,
    avgLast,
    change: avgFirst !== null && avgLast !== null ? avgLast - avgFirst : null,
    tasks: days.reduce((a, d) => a + d.tasks, 0),
    xp: days.reduce((a, d) => a + d.xp, 0),
    bestDay,
  };
};
