// src/domain/levelUp.test.ts
import { describe, expect, it } from 'vitest';
import { getLevelProgress, LEVEL_UP_REQUIRED, nextLevelOf, pickStretchTask } from './levelUp';
import { completeTask, computeBadges, createInitialState } from './progress';
import { MAIN_TASKS } from './tasks';

const TODAY = '2026-11-27';

describe('level up', () => {
  it('offers a next level only for L2–L5', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((l) => nextLevelOf(l as 0))).toEqual([null, null, 3, 4, 5, 6, null, null]);
  });

  it('counts main tasks at this level or above inside the 7-day window only', () => {
    let s = createInitialState();
    s = completeTask(s, '2026-11-20', 'l3_question'); // 7 days ago: outside
    s = completeTask(s, '2026-11-21', 'l3_question'); // window start
    s = completeTask(s, '2026-11-25', 'l4_story'); // higher level counts
    s = completeTask(s, '2026-11-25', 'r_walk'); // recharge never counts
    s = completeTask(s, '2026-11-26', 'l2_eye'); // lower-only task does not count for L3
    const p = getLevelProgress(s, 3, TODAY);
    expect(p).toEqual({ done: 2, required: LEVEL_UP_REQUIRED, ready: false, next: 4 });
  });

  it('becomes ready at 3 tasks and caps the displayed count', () => {
    let s = createInitialState();
    for (const [d, id] of [['2026-11-24', 'l3_question'], ['2026-11-25', 'l3_no'], ['2026-11-26', 'l3_voicenote'], [TODAY, 'l3_compliment']]) {
      s = completeTask(s, d, id);
    }
    expect(getLevelProgress(s, 3, TODAY)).toEqual({ done: 3, required: 3, ready: true, next: 4 });
  });

  it('is never ready at the top or for support levels', () => {
    let s = createInitialState();
    for (const d of ['2026-11-25', '2026-11-26', TODAY]) s = completeTask(s, d, 'l6_mentor');
    expect(getLevelProgress(s, 6, TODAY).ready).toBe(false);
  });

  it('picks a deterministic stretch task from the next level only, not the excluded one', () => {
    for (const level of [2, 3, 4, 5] as const) {
      const task = pickStretchTask(level, TODAY);
      expect(task).not.toBeNull();
      expect(task!.levels).toContain(level + 1);
      expect(task!.levels).not.toContain(level);
      expect(pickStretchTask(level, TODAY)).toEqual(task);
      expect(pickStretchTask(level, TODAY, task!.id)?.id).not.toBe(task!.id);
    }
    expect(pickStretchTask(6, TODAY)).toBeNull();
    expect(pickStretchTask(1, TODAY)).toBeNull();
  });

  it('awards the Level Up badge only for a task completed as a stretch', () => {
    const plain = completeTask(createInitialState(), TODAY, 'l4_story');
    expect(computeBadges(plain)).not.toContain('stretch');
    const stretched = completeTask(createInitialState(), TODAY, 'l4_story', { stretch: true });
    expect(stretched.stretchDone).toEqual([TODAY]);
    expect(computeBadges(stretched)).toContain('stretch');
  });

  it('has a stretch pool for every stretch level', () => {
    for (const level of [2, 3, 4, 5]) {
      expect(MAIN_TASKS.some((t) => t.levels.includes((level + 1) as 3) && !t.levels.includes(level as 2))).toBe(true);
    }
  });
});
