// src/domain/storage.ts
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
