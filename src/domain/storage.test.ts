// src/domain/storage.test.ts
import { describe, expect, it } from 'vitest';
import { applyCheckin, createInitialState } from './progress';
import { loadState, parseState, saveState, STORAGE_KEY } from './storage';

describe('storage', () => {
  it('round-trips state through localStorage', () => {
    const s = applyCheckin(createInitialState(), '2026-11-27', 42);
    expect(saveState(s)).toBe(true);
    expect(loadState()).toEqual(s);
  });

  it('returns a fresh state for corrupted JSON', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(loadState()).toEqual(createInitialState());
  });

  it('drops tampered or malformed fields instead of trusting them', () => {
    const parsed = parseState({
      version: 1,
      checkins: { '2026-11-27': 250, 'bad-key': 50, '2026-11-26': 'x' },
      completed: { '2026-11-27': ['l2_eye', 'l2_eye', 'evil', 5] },
      xp: -100,
      streak: 3.7,
      bestStreak: 'lots',
      lastCheckin: '<script>',
      freezeWeek: '2026-11-23',
    });
    expect(parsed.checkins).toEqual({ '2026-11-27': 100 });
    expect(parsed.completed).toEqual({ '2026-11-27': ['l2_eye'] });
    expect(parsed.xp).toBe(0);
    expect(parsed.streak).toBe(3);
    expect(parsed.bestStreak).toBe(0);
    expect(parsed.lastCheckin).toBeNull();
    expect(parsed.freezeWeek).toBe('2026-11-23');
  });

  it('rejects unknown versions', () => {
    expect(parseState({ version: 2, xp: 999 })).toEqual(createInitialState());
  });

  it('survives unavailable storage', () => {
    const throwing = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    };
    expect(loadState(throwing)).toEqual(createInitialState());
    expect(saveState(createInitialState(), throwing)).toBe(false);
  });
});
