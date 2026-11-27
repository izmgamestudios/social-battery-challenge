// src/domain/selfTest.ts
import { clampBattery, SAFETY_THRESHOLD } from './levels';
import { addDays, isDateKey, weekStartKey, type ProgressState } from './progress';

/**
 * A weekly, non-clinical check on social energy. It only looks at social habits, so it
 * never places anyone in the support range (L0–L1): only the person can say they are there.
 */
export const SELF_TEST_QUESTIONS = ['energy', 'reach_out', 'speak_up', 'be_seen', 'recover'] as const;
export type SelfTestQuestion = (typeof SELF_TEST_QUESTIONS)[number];

/** Answers run from 0 ("not at all") to 4 ("almost always"). */
export const ANSWER_MAX = 4;
export const ANSWER_VALUES = [0, 1, 2, 3, 4] as const;

/** Lowest and highest battery the self-test can suggest. */
export const SUGGEST_MIN = SAFETY_THRESHOLD;
export const SUGGEST_MAX = 95;

export interface SelfTestResult {
  /** One answer per question, in SELF_TEST_QUESTIONS order. */
  answers: number[];
  /** Suggested battery percent; the person decides whether to use it. */
  suggested: number;
}

export const isValidAnswers = (answers: unknown): answers is number[] =>
  Array.isArray(answers) &&
  answers.length === SELF_TEST_QUESTIONS.length &&
  answers.every((a) => typeof a === 'number' && Number.isInteger(a) && a >= 0 && a <= ANSWER_MAX);

/** Maps the total (0–20) linearly onto 15–95 %. */
export const suggestBattery = (answers: readonly number[]): number => {
  const total = answers.reduce((sum, a) => sum + a, 0);
  const maxTotal = SELF_TEST_QUESTIONS.length * ANSWER_MAX;
  return clampBattery(SUGGEST_MIN + (total / maxTotal) * (SUGGEST_MAX - SUGGEST_MIN));
};

export const getSelfTest = (state: ProgressState, weekKey: string): SelfTestResult | undefined => state.selfTests[weekKey];

/** Saves (or replaces) this week's answers. Invalid answers leave the state unchanged. */
export const recordSelfTest = (state: ProgressState, todayKey: string, answers: readonly number[]): ProgressState => {
  if (!isValidAnswers(answers)) return state;
  const weekKey = weekStartKey(todayKey);
  return {
    ...state,
    selfTests: { ...state.selfTests, [weekKey]: { answers: [...answers], suggested: suggestBattery(answers) } },
  };
};

export interface SelfTestTrendPoint {
  weekKey: string;
  suggested: number | null;
}

/** The last `weeks` weeks, oldest first, ending with the current week. */
export const getSelfTestTrend = (state: ProgressState, todayKey: string, weeks = 4): SelfTestTrendPoint[] => {
  const current = weekStartKey(todayKey);
  return Array.from({ length: weeks }, (_, i) => {
    const weekKey = addDays(current, -7 * (weeks - 1 - i));
    return { weekKey, suggested: state.selfTests[weekKey]?.suggested ?? null };
  });
};

/** Validates stored self-tests; recomputes the suggestion so it can't be tampered with. */
export const parseSelfTests = (raw: unknown): Record<string, SelfTestResult> => {
  const out: Record<string, SelfTestResult> = {};
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return out;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!isDateKey(key) || weekStartKey(key) !== key) continue;
    const answers = (value as { answers?: unknown } | null)?.answers;
    if (isValidAnswers(answers)) out[key] = { answers: [...answers], suggested: suggestBattery(answers) };
  }
  return out;
};

export const latestSelfTest = (state: ProgressState): ({ weekKey: string } & SelfTestResult) | null => {
  const keys = Object.keys(state.selfTests).sort();
  const last = keys[keys.length - 1];
  return last ? { weekKey: last, ...state.selfTests[last] } : null;
};
