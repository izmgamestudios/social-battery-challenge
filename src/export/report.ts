// src/export/report.ts
import { buildBoard, countByStatus, type BoardEntry } from '../domain/board';
import { getLevel, type LevelId } from '../domain/levels';
import { customTasksAsTasks, isDateKey, type ProgressState } from '../domain/progress';
import { latestSelfTest } from '../domain/selfTest';

/** Translation function shape (react-i18next `t`), kept minimal for testability. */
export type Translate = (key: string, options?: Record<string, unknown>) => string;

export interface ReportTaskRow {
  date: string;
  kind: string;
  task: string;
  level: string;
  type: string;
  status: string;
  xp: number;
}

export interface Report {
  title: string;
  generatedAt: string;
  language: string;
  summaryTitle: string;
  summary: Array<[string, string]>;
  checkinsTitle: string;
  checkinHeaders: [string, string, string];
  checkins: Array<[string, number, string]>;
  tasksTitle: string;
  taskHeaders: [string, string, string, string, string, string, string];
  tasks: ReportTaskRow[];
  disclaimer: string;
}

const levelName = (t: Translate, id: LevelId | null) => (id === null ? '' : `L${id} · ${t(`levels.l${id}`)}`);

export const taskText = (t: Translate, entry: Pick<BoardEntry, 'task'>): string =>
  entry.task.customText ?? t(`tasks.${entry.task.id}`);

export const buildReport = (state: ProgressState, t: Translate, language: string, todayKey: string, now = new Date()): Report => {
  const lastValue = state.lastCheckin ? state.checkins[state.lastCheckin] : undefined;
  const current = typeof lastValue === 'number' ? getLevel(lastValue).id : null;
  const board = buildBoard(state, todayKey, current, customTasksAsTasks(state));
  const counts = countByStatus(board);
  const selfTest = latestSelfTest(state);

  const checkins = Object.keys(state.checkins)
    .filter(isDateKey)
    .sort()
    .map((d): [string, number, string] => [d, state.checkins[d], levelName(t, getLevel(state.checkins[d]).id)]);

  return {
    title: t('app.title'),
    generatedAt: now.toISOString(),
    language,
    summaryTitle: t('report.summary'),
    summary: [
      [t('report.currentLevel'), levelName(t, current) || '–'],
      [t('stats.xp'), String(state.xp)],
      [t('stats.streak'), t('stats.streakDays', { count: state.streak })],
      [t('stats.best'), t('stats.streakDays', { count: state.bestStreak })],
      [t('report.checkins'), String(checkins.length)],
      [t('board.status.done'), String(counts.done)],
      [t('board.status.todo'), String(counts.todo)],
      [t('board.status.cancelled'), String(counts.cancelled)],
      [t('board.status.missed'), String(counts.missed)],
      [t('report.selfTest'), selfTest ? `${selfTest.weekKey} · ${selfTest.suggested}%` : '–'],
    ],
    checkinsTitle: t('report.checkinsTitle'),
    checkinHeaders: [t('report.date'), t('report.battery'), t('report.level')],
    checkins,
    tasksTitle: t('report.tasksTitle'),
    taskHeaders: [t('report.date'), t('report.kind'), t('report.task'), t('report.level'), t('report.type'), t('report.status'), t('stats.xp')],
    tasks: board.map((e) => ({
      date: e.dateKey,
      kind: t(`board.kind.${e.kind}`),
      task: taskText(t, e),
      level: e.level === null ? '' : `L${e.level}`,
      type: t(`taskTypes.${e.task.type}`),
      status: t(`board.status.${e.status}`),
      xp: e.xp,
    })),
    disclaimer: t('app.disclaimer'),
  };
};
