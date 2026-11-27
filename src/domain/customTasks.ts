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
 * Words that never belong in a challenge task (see SAFETY.md). This is a first
 * filter for the device and for task packs; every community suggestion is also
 * reviewed by a maintainer. Matching is case-folded and starts at a word edge,
 * so "skills" never matches "kill" and "kuş" never matches "kus".
 *
 * WHOLE: the term must stand alone. STEMS: the term starts a word and may take
 * any ending, which suits Turkish suffixes ("intihar" → "intiharı").
 * Add to these lists when reviewers decline a suggestion for the same reason twice.
 */
export const BLOCKED_WHOLE: readonly string[] = [
  // self-harm and suicide
  'hurt yourself', 'cut yourself', 'end it all', 'die',
  // weapons ("gun" alone is left out: it is "gün" typed without Turkish letters)
  'guns', 'firearm', 'knife', 'weapon', 'weapons',
  // substances ("weed" is left out: weeding a garden is a fine recharge task)
  'drug', 'drugs', 'vape',
  // dares and pranks
  'dare', 'prank', 'pranks',
  // turkish
  // ("kus" alone is left out: it is "kuş" typed without Turkish letters; "esrar" is whole-word because of "esrarengiz")
  'silah', 'bıçak', 'ot iç', 'aç kal', 'esrar',
];

export const BLOCKED_STEMS: readonly string[] = [
  // self-harm, suicide, eating disorders
  'suicid', 'self-harm', 'self harm', 'selfharm', 'overdos', 'starv', 'purg', 'anorexi', 'bulimi', 'calorie', 'kill',
  // substances and gambling
  'alcohol', 'drunk', 'cocaine', 'gambl', 'casino', 'betting',
  // sexual content
  'nude', 'naked', 'sexting',
  // turkish
  'intihar', 'öldür', 'kendine zarar', 'kendini kes', 'kustur', 'kusmak', 'kusar', 'anoreksi', 'kalori', 'aç kalmak',
  'alkol', 'sarhoş', 'uyuşturucu', 'kokain', 'kumar', 'bahis', 'çıplak', 'silahla',
];

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const WHOLE_RE = BLOCKED_WHOLE.map((w) => new RegExp(`(^|[^\\p{L}])${escapeRe(foldCase(w))}([^\\p{L}]|$)`, 'u'));
const STEM_RE = BLOCKED_STEMS.map((w) => new RegExp(`(^|[^\\p{L}])${escapeRe(foldCase(w))}`, 'u'));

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
export function foldCase(text: string): string {
  return text.toLocaleLowerCase('tr').replace(/ı/g, 'i');
}

export const containsBlocked = (text: string): boolean => {
  const lower = foldCase(text);
  return WHOLE_RE.some((re) => re.test(lower)) || STEM_RE.some((re) => re.test(lower));
};

/** Shared by the in-app form and the task-pack check, so both apply the same rules. */
export const validateTaskText = (rawText: string): 'tooShort' | 'tooLong' | 'link' | 'unsafe' | null => {
  const text = normalizeText(rawText);
  if (text.length < CUSTOM_MIN_LENGTH) return 'tooShort';
  if (text.length > CUSTOM_MAX_LENGTH) return 'tooLong';
  if (LINK_RE.test(text)) return 'link';
  if (containsBlocked(text)) return 'unsafe';
  return null;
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
  const textError = validateTaskText(text);
  if (textError) return textError;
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
