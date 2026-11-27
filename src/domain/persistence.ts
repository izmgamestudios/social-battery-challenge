// src/domain/persistence.ts
import { clearChunks, decodePayload, documentJar, encodePayload, readChunks, writeChunks, type CookieJar } from './cookieStore';
import type { ProgressState } from './progress';
import { clearState, loadState, parseState, saveState } from './storage';

export type SaveTarget = 'cookie' | 'local' | 'none';

export interface SaveReport {
  target: SaveTarget;
  /** True when the data no longer fits the cookie budget. */
  tooLarge: boolean;
}

/** Newer of two states by `savedAt`; ties keep the first. */
export const pickNewer = (a: ProgressState, b: ProgressState | null): ProgressState =>
  b !== null && b.savedAt > a.savedAt ? b : a;

export const loadFromCookies = async (jar: CookieJar | null = documentJar()): Promise<ProgressState | null> => {
  if (!jar) return null;
  try {
    const payload = readChunks(jar);
    if (!payload) return null;
    return parseState(JSON.parse(await decodePayload(payload)));
  } catch {
    return null;
  }
};

/**
 * Cookies are the primary store. Local storage keeps a mirror so nothing is
 * lost where cookies are blocked (some embedded frames) or the data has
 * outgrown the cookie budget.
 */
export const persist = async (state: ProgressState, jar: CookieJar | null = documentJar()): Promise<SaveReport> => {
  const local = saveState(state);
  if (!jar) return { target: local ? 'local' : 'none', tooLarge: false };
  const result = writeChunks(jar, await encodePayload(JSON.stringify(state)));
  if (result === 'saved') return { target: 'cookie', tooLarge: false };
  return { target: local ? 'local' : 'none', tooLarge: result === 'too_large' };
};

export const loadInitial = (): ProgressState => loadState();

export const clearAll = (jar: CookieJar | null = documentJar()): void => {
  clearState();
  if (jar) {
    try {
      clearChunks(jar);
    } catch {
      // nothing to clear
    }
  }
};
