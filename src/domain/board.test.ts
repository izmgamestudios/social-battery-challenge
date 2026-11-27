// src/domain/board.test.ts
import { describe, expect, it } from 'vitest';
import { buildBoard, countByStatus, countByWeek, filterBoard, BOARD_KINDS, BOARD_STATUSES } from './board';
import { applyCheckin, completeTask, createInitialState, recordAssigned, setWeeklyTask, toggleCancel } from './progress';

const TODAY = '2026-11-27'; // Friday; week starts 2026-11-23

const seeded = () => {
  let s = createInitialState();
  for (const d of ['2026-11-25', '2026-11-26', TODAY]) s = applyCheckin(s, d, 40);
  s = recordAssigned(s, '2026-11-25', [{ kind: 'daily', id: 'l3_question' }, { kind: 'recharge', id: 'r_walk' }]);
  s = recordAssigned(s, '2026-11-26', [{ kind: 'daily', id: 'l3_no' }, { kind: 'recharge', id: 'r_coffee' }]);
  s = recordAssigned(s, TODAY, [{ kind: 'daily', id: 'l3_opinion' }, { kind: 'recharge', id: 'r_breath' }]);
  s = completeTask(s, '2026-11-25', 'l3_question');
  s = toggleCancel(s, '2026-11-26', 'r_coffee');
  s = setWeeklyTask(s, '2026-11-23', 'l3_call_friend');
  return s;
};

describe('task board', () => {
  it('gives each task a status: done, cancelled, to do (today) or missed (past)', () => {
    const board = buildBoard(seeded(), TODAY, 3);
    const status = (id: string) => board.find((e) => e.task.id === id)?.status;
    expect(status('l3_question')).toBe('done');
    expect(status('r_walk')).toBe('missed');
    expect(status('l3_no')).toBe('missed');
    expect(status('r_coffee')).toBe('cancelled');
    expect(status('l3_opinion')).toBe('todo');
    expect(status('l3_call_friend')).toBe('todo'); // weekly, this week
    expect(status('lv3_speak3')).toBe('todo'); // level task for the current level
  });

  it('gives the weekly task double XP and the level task 100 XP', () => {
    const board = buildBoard(seeded(), TODAY, 3);
    expect(board.find((e) => e.kind === 'weekly')?.xp).toBe(30);
    expect(board.find((e) => e.kind === 'level')?.xp).toBe(100);
  });

  it('marks a weekly task done when completed on any day of its week, and missed after the week', () => {
    const s = completeTask(seeded(), '2026-11-24', 'l3_call_friend');
    expect(buildBoard(s, TODAY, 3).find((e) => e.kind === 'weekly')?.status).toBe('done');
    expect(buildBoard(seeded(), '2026-12-01', 3).find((e) => e.kind === 'weekly')?.status).toBe('missed');
  });

  it('marks the level task done and counts it once', () => {
    const s = completeTask(seeded(), TODAY, 'lv3_speak3');
    expect(s.levelTasksDone).toEqual([3]);
    expect(s.xp).toBe(15 + 100);
    expect(buildBoard(s, TODAY, 3).filter((e) => e.kind === 'level')).toHaveLength(1);
  });

  it('counts by status and by week', () => {
    const board = buildBoard(seeded(), TODAY, 3);
    expect(countByStatus(board)).toEqual({ done: 1, todo: 4, cancelled: 1, missed: 2 });
    const weeks = countByWeek(board, TODAY);
    expect(weeks).toHaveLength(6);
    expect(weeks[5].weekKey).toBe('2026-11-23');
    expect(weeks[5].done + weeks[5].todo + weeks[5].cancelled + weeks[5].missed).toBe(8);
  });

  it('filters by status, kind and period', () => {
    const board = buildBoard(seeded(), TODAY, 3);
    const all = { statuses: [...BOARD_STATUSES], kinds: [...BOARD_KINDS], period: 'all' as const };
    expect(filterBoard(board, { ...all, statuses: ['missed'] }, TODAY).map((e) => e.task.id).sort()).toEqual(['l3_no', 'r_walk']);
    expect(filterBoard(board, { ...all, kinds: ['recharge'] }, TODAY)).toHaveLength(3);
    expect(filterBoard(board, { ...all, period: 'today' }, TODAY).map((e) => e.kind).sort()).toEqual(['daily', 'level', 'recharge', 'weekly']);
  });

  it('cancel toggles, cannot cancel a done task, and completing un-cancels', () => {
    let s = toggleCancel(seeded(), TODAY, 'l3_opinion');
    expect(s.cancelled[TODAY]).toEqual(['l3_opinion']);
    s = toggleCancel(s, TODAY, 'l3_opinion');
    expect(s.cancelled[TODAY]).toBeUndefined();
    s = toggleCancel(s, TODAY, 'l3_opinion');
    s = completeTask(s, TODAY, 'l3_opinion');
    expect(s.cancelled[TODAY]).toBeUndefined();
    expect(toggleCancel(s, TODAY, 'l3_opinion')).toBe(s);
  });

  it('replaces an unfinished task of the same kind when the day is re-assigned', () => {
    let s = recordAssigned(seeded(), TODAY, [{ kind: 'daily', id: 'l4_story' }]);
    expect(s.assigned[TODAY]).toEqual(['recharge:r_breath', 'daily:l4_story']);
    s = completeTask(s, TODAY, 'l4_story');
    s = recordAssigned(s, TODAY, [{ kind: 'daily', id: 'l3_opinion' }]);
    expect(s.assigned[TODAY]).toContain('daily:l4_story');
    expect(recordAssigned(s, TODAY, [{ kind: 'daily', id: 'l3_opinion' }])).toBe(s);
  });
});
