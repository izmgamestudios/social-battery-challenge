// src/domain/tasks.test.ts
import { describe, expect, it } from 'vitest';
import type { LevelId } from './levels';
import { ALL_TASKS, MAIN_TASKS, pickDailyTasks } from './tasks';
import { en } from '../i18n/locales/en';
import { tr } from '../i18n/locales/tr';

describe('tasks', () => {
  it('gives no tasks to L0 and L1', () => {
    expect(pickDailyTasks(0, '2026-11-27')).toBeNull();
    expect(pickDailyTasks(1, '2026-11-27')).toBeNull();
  });

  it('gives every task-eligible level a main task from its own pool plus a recharge step', () => {
    for (const level of [2, 3, 4, 5, 6, 7] as LevelId[]) {
      const daily = pickDailyTasks(level, '2026-11-27');
      expect(daily).not.toBeNull();
      expect(daily!.main.levels).toContain(level);
      expect(daily!.recharge.type).toBe('recharge');
    }
  });

  it('is deterministic for the same day and varies across days', () => {
    expect(pickDailyTasks(3, '2026-11-27')).toEqual(pickDailyTasks(3, '2026-11-27'));
    const ids = new Set(
      Array.from({ length: 30 }, (_, i) => pickDailyTasks(3, `2026-12-${String(i + 1).padStart(2, '0')}`)!.main.id),
    );
    expect(ids.size).toBeGreaterThan(1);
  });

  it('has unique ids and a translation for every task in both languages', () => {
    const ids = ALL_TASKS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(en.tasks).toHaveProperty(id);
      expect(tr.tasks).toHaveProperty(id);
    }
  });

  it('never offers tasks to L0/L1 in the task pool', () => {
    for (const task of MAIN_TASKS) {
      expect(task.levels.every((l) => l >= 2)).toBe(true);
    }
  });
});

describe('task pool size and rotation', () => {
  it('has 100 tasks in total and at least 11 per task level', async () => {
    const { RECHARGE_TASKS } = await import('./tasks');
    expect(ALL_TASKS).toHaveLength(100);
    expect(RECHARGE_TASKS.length).toBeGreaterThanOrEqual(8);
    const counts = [2, 3, 4, 5, 6, 7].map((l) => MAIN_TASKS.filter((t) => t.levels.includes(l as LevelId)).length);
    expect(counts).toEqual([15, 15, 21, 21, 14, 11]);
  });

  it('does not repeat a main task for 14 days when the level pool is big enough', async () => {
    const { applyCheckin, completeTask, createInitialState, getRecentTaskIds, addDays } = await import('./progress');
    const { NO_REPEAT_DAYS } = await import('./tasks');
    for (const level of [2, 3, 4, 5] as LevelId[]) {
      let s = createInitialState();
      const seen: string[] = [];
      for (let i = 0; i < NO_REPEAT_DAYS; i += 1) {
        const day = addDays('2026-12-01', i);
        s = applyCheckin(s, day, 50);
        const pick = pickDailyTasks(level, day, getRecentTaskIds(s, day, NO_REPEAT_DAYS))!;
        seen.push(pick.main.id);
        s = completeTask(s, day, pick.main.id);
      }
      expect(new Set(seen).size).toBe(NO_REPEAT_DAYS);
    }
  });

  it('falls back to the full pool when every task was done recently', () => {
    const everything = new Set(MAIN_TASKS.map((t) => t.id));
    expect(pickDailyTasks(6, '2026-12-01', everything)?.main.levels).toContain(6);
  });

  it('keeps every task text short enough for a phone card', () => {
    for (const id of ALL_TASKS.map((t) => t.id)) {
      expect((en.tasks as Record<string, string>)[id].length).toBeLessThanOrEqual(110);
      expect((tr.tasks as Record<string, string>)[id].length).toBeLessThanOrEqual(110);
    }
  });
});
