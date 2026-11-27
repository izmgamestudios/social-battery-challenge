// src/domain/levels.ts

export type LevelId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface Level {
  id: LevelId;
  /** Inclusive lower bound (percent). */
  min: number;
  /** Exclusive upper bound (percent); the last level includes 100. */
  max: number;
  /** Fill colour for bars, rings and borders. */
  color: string;
  /** Darker shade for text on white: at least 4.5:1 (WCAG AA). */
  text: string;
}

/** Below this value the app shows support resources instead of tasks. */
export const SAFETY_THRESHOLD = 15;

export const LEVELS: readonly Level[] = [
  { id: 0, min: 0, max: 5, color: '#64748b', text: '#475569' },
  { id: 1, min: 5, max: 15, color: '#7c8db5', text: '#4a5a85' },
  { id: 2, min: 15, max: 30, color: '#0ea5e9', text: '#0369a1' },
  { id: 3, min: 30, max: 50, color: '#14b8a6', text: '#0f766e' },
  { id: 4, min: 50, max: 70, color: '#22c55e', text: '#15803d' },
  { id: 5, min: 70, max: 85, color: '#eab308', text: '#a16207' },
  { id: 6, min: 85, max: 95, color: '#f97316', text: '#c2410c' },
  { id: 7, min: 95, max: 101, color: '#ef4444', text: '#b91c1c' },
];

export const clampBattery = (value: number): number => {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
};

export const getLevel = (battery: number): Level => {
  const value = clampBattery(battery);
  const level = LEVELS.find((l) => value >= l.min && value < l.max);
  // LEVELS covers 0..100 without gaps, so the fallback is unreachable but keeps types total.
  return level ?? LEVELS[LEVELS.length - 1];
};

export const needsSupport = (battery: number): boolean => clampBattery(battery) < SAFETY_THRESHOLD;
