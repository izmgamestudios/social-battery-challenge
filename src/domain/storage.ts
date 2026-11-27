// src/domain/storage.ts
import { parseSelfTests } from './selfTest';
import { clampBattery } from './levels';
import { CUSTOM_MAX_COUNT, customToTask, isCustomTask, type CustomTask } from './customTasks';
import { findTask } from './tasks';
import { createInitialState, isDateKey, type ProgressState } from './progress';

export const STORAGE_KEY = 'sbc_progress_v1';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const toNonNegativeInt = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;

const toDateKeyOrNull = (value: unknown): string | null =>
  typeof value === 'string' && isDateKey(value) ? value : null;

/**
 * Validates untrusted JSON from localStorage. Anything malformed is dropped
 * rather than trusted, so a tampered or corrupted entry can't break the UI.
 */
export const parseState = (raw: unknown): ProgressState => {
  const base = createInitialState();
  if (!isRecord(raw) || raw.version !== 1) return base;

  const checkins: Record<string, number> = {};
  if (isRecord(raw.checkins)) {
    for (const [key, value] of Object.entries(raw.checkins)) {
      if (isDateKey(key) && typeof value === 'number' && Number.isFinite(value)) {
        checkins[key] = clampBattery(value);
      }
    }
  }

  // Custom tasks first: completions of them are only valid if the task still exists.
  const customTasks: CustomTask[] = [];
  if (Array.isArray(raw.customTasks)) {
    const seen = new Set<string>();
    for (const item of raw.customTasks) {
      if (customTasks.length >= CUSTOM_MAX_COUNT) break;
      if (isCustomTask(item) && !seen.has(item.id) && isDateKey(item.createdAt)) {
        seen.add(item.id);
        customTasks.push({ id: item.id, text: item.text, level: item.level, type: item.type, createdAt: item.createdAt });
      }
    }
  }
  const extra = customTasks.map(customToTask);

  const completed: Record<string, string[]> = {};
  if (isRecord(raw.completed)) {
    for (const [key, value] of Object.entries(raw.completed)) {
      if (!isDateKey(key) || !Array.isArray(value)) continue;
      const ids = [...new Set(value.filter((id): id is string => typeof id === 'string' && findTask(id, extra) !== undefined))];
      if (ids.length > 0) completed[key] = ids;
    }
  }

  const idList = (value: unknown, valid: (id: string) => boolean): string[] =>
    Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string' && valid(id)))] : [];
  const byDate = (value: unknown, valid: (id: string) => boolean): Record<string, string[]> => {
    const out: Record<string, string[]> = {};
    if (!isRecord(value)) return out;
    for (const [key, ids] of Object.entries(value)) {
      if (!isDateKey(key)) continue;
      const list = idList(ids, valid);
      if (list.length > 0) out[key] = list;
    }
    return out;
  };
  const knownTask = (id: string) => findTask(id, extra) !== undefined;
  const ASSIGNED_RE = /^(daily|recharge|stretch):(.+)$/;

  const byWeek = (value: unknown): Record<string, string> => {
    const out: Record<string, string> = {};
    if (!isRecord(value)) return out;
    for (const [key, id] of Object.entries(value)) {
      if (isDateKey(key) && typeof id === 'string' && knownTask(id)) out[key] = id;
    }
    return out;
  };
  const weekly = byWeek(raw.weekly);

  return {
    version: 1,
    checkins,
    completed,
    xp: toNonNegativeInt(raw.xp),
    streak: toNonNegativeInt(raw.streak),
    bestStreak: toNonNegativeInt(raw.bestStreak),
    lastCheckin: toDateKeyOrNull(raw.lastCheckin),
    freezeWeek: toDateKeyOrNull(raw.freezeWeek),
    stretchDone: Array.isArray(raw.stretchDone)
      ? [...new Set(raw.stretchDone.filter((d): d is string => typeof d === 'string' && isDateKey(d)))]
      : [],
    unlockedLevel: Math.min(7, toNonNegativeInt(raw.unlockedLevel)),
    customTasks,
    cancelled: byDate(raw.cancelled, knownTask),
    assigned: byDate(raw.assigned, (k) => {
      const m = ASSIGNED_RE.exec(k);
      return m !== null && knownTask(m[2]);
    }),
    weekly,
    picks: byWeek(raw.picks),
    levelTasksDone: [...new Set(
      (Array.isArray(raw.levelTasksDone) ? raw.levelTasksDone : []).filter(
        (n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 2 && n <= 7,
      ),
    )].sort((a, b) => a - b),
    selfTests: parseSelfTests(raw.selfTests),
    savedAt: toNonNegativeInt(raw.savedAt),
  };
};

export const loadState = (storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): ProgressState => {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    return raw ? parseState(JSON.parse(raw)) : createInitialState();
  } catch {
    return createInitialState();
  }
};

export const saveState = (
  state: ProgressState,
  storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage,
): boolean => {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
};

export const clearState = (storage: Pick<Storage, 'removeItem'> | undefined = globalThis.localStorage): void => {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be unavailable (private mode, sandboxed frames); nothing to clear then.
  }
};
