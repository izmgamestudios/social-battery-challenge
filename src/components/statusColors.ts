// src/components/statusColors.ts
import type { BoardStatus } from '../domain/board';

export const STATUS_COLORS: Record<BoardStatus, string> = {
  done: '#16a34a',
  todo: '#2563eb',
  cancelled: '#94a3b8',
  missed: '#f59e0b',
};

/** Darker shades for white text on status chips: at least 4.5:1 (WCAG AA). */
export const STATUS_CHIP_COLORS: Record<BoardStatus, string> = {
  done: '#15803d',
  todo: '#1d4ed8',
  cancelled: '#475569',
  missed: '#b45309',
};
