// src/components/statusColors.ts
import type { BoardStatus } from '../domain/board';

export const STATUS_COLORS: Record<BoardStatus, string> = {
  done: '#16a34a',
  todo: '#2563eb',
  cancelled: '#94a3b8',
  missed: '#f59e0b',
};
