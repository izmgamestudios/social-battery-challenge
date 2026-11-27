// src/domain/demoData.ts
import { addDays, applyCheckin, completeTask, createInitialState, toggleCancel, type ProgressState } from './progress';
import { recordSelfTest } from './selfTest';
import { WEEKLY_MULTIPLIER } from './tasks';
import { planToday, syncToday } from './today';

export const DEMO_DAYS = 21;

/** Battery climbs from L2 into L3 with a dip, like a real three weeks. */
const DEMO_BATTERY = [22, 24, 23, 26, 28, 27, 25, 29, 31, 30, 33, 35, 34, 32, 36, 38, 37, 40, 42, 41, 44];

/**
 * Sample progress for the demo page: built with the same rules as real use, so the
 * board, growth chart and exports look exactly as they would for a person.
 */
export const buildDemoState = (todayKey: string, now = Date.now()): ProgressState => {
  let state = createInitialState();
  const start = addDays(todayKey, -(DEMO_DAYS - 1));
  for (let i = 0; i < DEMO_DAYS; i++) {
    const day = addDays(start, i);
    state = syncToday(applyCheckin(state, day, DEMO_BATTERY[i]), day);
    const plan = planToday(state, day);
    if (!plan?.daily) continue;
    const isToday = i === DEMO_DAYS - 1;
    // Today stays open so the visitor can try the tasks.
    if (isToday) continue;
    if (i % 6 === 4) {
      state = toggleCancel(state, day, plan.daily.main.id);
    } else if (i % 5 !== 3) {
      state = completeTask(state, day, plan.daily.main.id);
    }
    if (i % 2 === 0) state = completeTask(state, day, plan.daily.recharge.id);
    if (plan.weekly && i % 7 === 5) state = completeTask(state, day, plan.weekly.id, { multiplier: WEEKLY_MULTIPLIER });
    if (i % 7 === 1) state = recordSelfTest(state, day, [1 + (i > 7 ? 1 : 0), 1, 1 + (i > 14 ? 1 : 0), 0 + (i > 7 ? 1 : 0), 2]);
  }
  return syncToday({ ...state, savedAt: now }, todayKey);
};

/** True when there is nothing worth protecting before loading the demo. */
export const isEmptyState = (state: ProgressState): boolean =>
  Object.keys(state.checkins).length === 0 && state.customTasks.length === 0 && state.xp === 0;
