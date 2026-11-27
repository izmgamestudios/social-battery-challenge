// src/domain/customTasks.ts
import type { LevelId } from './levels';
import type { Task, TaskType } from './tasks';

export interface CustomTask {
  /** `c_` prefix keeps custom ids apart from built-in ones. */
  id: string;
  text: string;
  level: LevelId;
  type: TaskType;
  /** dateKey the task was added. */
  createdAt: string;
}

export const CUSTOM_MIN_LENGTH = 10;
export const CUSTOM_MAX_LENGTH = 110;
export const CUSTOM_MAX_COUNT = 50;
/** Custom tasks are social steps; L0–L1 get support, never tasks. */
export const CUSTOM_LEVELS: readonly LevelId[] = [2, 3, 4, 5, 6, 7];
export const CUSTOM_TYPES: readonly TaskType[] = ['contact', 'voice', 'camera', 'broadcast', 'stage', 'recharge'];

export type SuggestionError = 'tooShort' | 'tooLong' | 'level' | 'type' | 'link' | 'unsafe' | 'limit' | 'duplicate';

/**
 * Words that never belong in a challenge task. This is a first filter for the
 * device only; every community suggestion is also reviewed by a maintainer.
 */
const BLOCKED = [
  'suicide', 'self-harm', 'self harm', 'kill', 'hurt yourself', 'cut yourself', 'overdose', 'starve',
  'intihar', 'öldür', 'kendine zarar', 'kendini kes', 'aç kal', 'kus',
];

const LINK_RE = /(https?:\/\/|www\.|\.(com|net|org|io|tr)\b)/i;

/** Collapses whitespace and strips control characters. */
export const normalizeText = (text: string): string =>
  text
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Case fold that works for Turkish and English text alike: Turkish lowercasing
 * turns "I" into "ı", so "ı" is folded to "i" before comparing.
 */
export const foldCase = (text: string): string => text.toLocaleLowerCase('tr').replace(/ı/g, 'i');

const containsBlocked = (text: string): boolean => {
  const lower = foldCase(text);
  return BLOCKED.some((word) => new RegExp(`(^|[^\\p{L}])${word}([^\\p{L}]|$)`, 'u').test(lower));
};

export const validateSuggestion = (
  rawText: string,
  level: number,
  type: string,
  existing: readonly CustomTask[] = [],
): SuggestionError | null => {
  const text = normalizeText(rawText);
  if (text.length < CUSTOM_MIN_LENGTH) return 'tooShort';
  if (text.length > CUSTOM_MAX_LENGTH) return 'tooLong';
  if (!CUSTOM_LEVELS.includes(level as LevelId)) return 'level';
  if (!CUSTOM_TYPES.includes(type as TaskType)) return 'type';
  if (LINK_RE.test(text)) return 'link';
  if (containsBlocked(text)) return 'unsafe';
  if (existing.length >= CUSTOM_MAX_COUNT) return 'limit';
  if (existing.some((t) => foldCase(t.text) === foldCase(text))) return 'duplicate';
  return null;
};

export const createCustomId = (now: number, random: () => number = Math.random): string =>
  `c_${now.toString(36)}${Math.floor(random() * 1e6).toString(36)}`;

export const customToTask = (c: CustomTask): Task => ({
  id: c.id,
  type: c.type,
  levels: [c.level],
  customText: c.text,
});

/** Shape check for data read back from storage. */
export const isCustomTask = (value: unknown): value is CustomTask => {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    /^c_[a-z0-9]{1,24}$/.test(v.id) &&
    typeof v.text === 'string' &&
    typeof v.level === 'number' &&
    typeof v.type === 'string' &&
    typeof v.createdAt === 'string' &&
    validateSuggestion(v.text, v.level, v.type) === null
  );
};
