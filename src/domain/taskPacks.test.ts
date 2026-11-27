// src/domain/taskPacks.test.ts
// CI gate for tasks/*.json: any rule a pack breaks fails this file.
import { describe, expect, it } from 'vitest';
import { ALL_TASKS, LEVEL_TASKS, pickCommunityTask, type Task } from './tasks';
import { checkPackTask, COMMUNITY_TASKS, loadPacks, PACKS } from './taskPacks';

const builtIn = new Set([...ALL_TASKS, ...LEVEL_TASKS].map((t) => t.id));

describe('tasks/*.json packs', () => {
  it('are all valid', () => {
    expect(PACKS.errors).toEqual([]);
    expect(PACKS.tasks.length).toBeGreaterThan(0);
  });

  it('never reuse a built-in id', () => {
    for (const t of PACKS.tasks) expect(builtIn.has(t.id)).toBe(false);
  });

  it('carry a credit for every task', () => {
    for (const t of COMMUNITY_TASKS) expect(t.suggestedBy).toMatch(/^[A-Za-z0-9-]+$/);
  });
});

describe('loadPacks', () => {
  const good = { id: 'cm_hello', level: 3, type: 'voice', suggestedBy: 'octo-cat', text: { en: 'Say hello to a neighbour today.', tr: 'Bugün bir komşuna merhaba de.' } };

  it('accepts a valid pack and featured week', () => {
    const r = loadPacks({ 'a.json': { featured: { '2026-11-30': 'cm_hello' }, tasks: [good] } });
    expect(r.errors).toEqual([]);
    expect(r.featured).toEqual({ '2026-11-30': 'cm_hello' });
  });

  it('uses the in-app rules for text', () => {
    const errors = checkPackTask({ ...good, text: { en: 'Visit www.example.com now please', tr: 'Bugün kumar oynamaya git, eğlenceli.' } }, 'x');
    expect(errors).toEqual(['x: text.en is link', 'x: text.tr is unsafe']);
  });

  it('reports schema problems with the file and index', () => {
    const r = loadPacks({
      '/tasks/b.json': {
        tasks: [
          { ...good, id: 'Bad Id' },
          { ...good, level: 1 },
          { ...good, suggestedBy: '@octo' },
          { ...good, extra: true },
          { ...good, text: { en: good.text.en } },
        ],
      },
    });
    expect(r.tasks).toHaveLength(0);
    expect(r.errors).toEqual([
      expect.stringContaining('b.json tasks[0]: id'),
      'b.json tasks[1]: level must be 2–7',
      'b.json tasks[2]: suggestedBy must be a GitHub username',
      'b.json tasks[3]: unknown field "extra"',
      'b.json tasks[4]: text.tr is missing',
    ]);
  });

  it('rejects duplicates across packs and built-in ids', () => {
    const r = loadPacks({ 'a.json': { tasks: [good] }, 'b.json': { tasks: [good, { ...good, id: 'cm_other' }, { ...good, id: 'l2_eye' }] } }, new Set(['l2_eye']));
    expect(r.tasks.map((t) => t.id)).toEqual(['cm_hello']);
    expect(r.errors).toEqual(['b.json tasks[0]: duplicate id cm_hello', 'b.json tasks[1]: duplicate text', expect.stringContaining('b.json tasks[2]: id')]);
  });

  it('drops featured weeks that are not Mondays or unknown tasks', () => {
    const r = loadPacks({ 'a.json': { featured: { '2026-12-01': 'cm_hello', '2026-12-07': 'cm_nope' }, tasks: [good] } });
    expect(r.featured).toEqual({});
    expect(r.errors).toHaveLength(2);
  });
});

describe('pickCommunityTask', () => {
  const pool: Task[] = [
    { id: 'cm_a', type: 'voice', levels: [3], suggestedBy: 'a' },
    { id: 'cm_b', type: 'voice', levels: [3], suggestedBy: 'b' },
    { id: 'cm_c', type: 'stage', levels: [6], suggestedBy: 'c' },
  ];

  it('is never offered at L0–L1', () => {
    expect(pickCommunityTask(0, '2026-11-23', [], pool, {})).toBeNull();
    expect(pickCommunityTask(1, '2026-11-23', [], pool, {})).toBeNull();
  });

  it('uses the featured task when it suits the level', () => {
    expect(pickCommunityTask(3, '2026-11-23', [], pool, { '2026-11-23': 'cm_b' })?.id).toBe('cm_b');
    expect(pickCommunityTask(2, '2026-11-23', [], pool, { '2026-11-23': 'cm_b' })?.id).toBe('cm_b');
    // Three levels up is too far: fall back to the rotation for the level.
    expect(pickCommunityTask(3, '2026-11-23', [], pool, { '2026-11-23': 'cm_c' })?.levels).toEqual([3]);
  });

  it('rotates through the level and is stable for the week', () => {
    const a = pickCommunityTask(3, '2026-11-23', [], pool, {});
    expect(pickCommunityTask(3, '2026-11-23', [], pool, {})).toBe(a);
    expect(pickCommunityTask(3, '2026-11-23', [a!.id], pool, {})?.id).not.toBe(a!.id);
    expect(pickCommunityTask(4, '2026-11-23', [], pool, {})).toBeNull();
  });
});
