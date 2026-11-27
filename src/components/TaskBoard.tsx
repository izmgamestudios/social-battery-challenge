// src/components/TaskBoard.tsx
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BOARD_KINDS,
  BOARD_STATUSES,
  countByStatus,
  countByWeek,
  filterBoard,
  type BoardEntry,
  type BoardFilter,
  type BoardKind,
  type BoardStatus,
} from '../domain/board';
import { StatusDonut, WeeklyBars } from './Charts';
import { STATUS_CHIP_COLORS, STATUS_COLORS } from './statusColors';

interface Props {
  entries: readonly BoardEntry[];
  todayKey: string;
}

const toggle = <T,>(list: readonly T[], item: T): T[] => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

function Chip({ active, onClick, color, children, testId }: { active: boolean; onClick: () => void; color?: string; children: React.ReactNode; testId?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      data-testid={testId}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
        active ? 'border-slate-800 bg-slate-800 text-white dark:border-slate-200 dark:bg-slate-200 dark:text-slate-900' : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
      }`}
    >
      {color && <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />}
      {children}
    </button>
  );
}

export function TaskBoard({ entries, todayKey }: Props) {
  const { t, i18n } = useTranslation();
  const [filter, setFilter] = useState<BoardFilter>({ statuses: [...BOARD_STATUSES], kinds: [...BOARD_KINDS], period: 'all' });
  const visible = useMemo(() => filterBoard(entries, filter, todayKey), [entries, filter, todayKey]);
  const counts = useMemo(() => countByStatus(visible), [visible]);
  const weeks = useMemo(() => countByWeek(entries.filter((e) => filter.kinds.includes(e.kind)), todayKey), [entries, filter.kinds, todayKey]);
  const fmt = new Intl.DateTimeFormat(i18n.resolvedLanguage ?? 'en', { day: 'numeric', month: 'short', weekday: 'short', timeZone: 'UTC' });
  const day = (key: string) => fmt.format(new Date(`${key}T00:00:00Z`));

  return (
    <section
      aria-labelledby="board-title"
      data-testid="task-board"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div>
        <h2 id="board-title" className="font-semibold">
          {t('board.title')}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">{t('board.intro')}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatusDonut counts={counts} />
        <WeeklyBars buckets={weeks} />
      </div>

      <div className="space-y-2">
        <div role="group" aria-label={t('board.periodLabel')} className="flex flex-wrap gap-2">
          {(['today', 'week', 'all'] as const).map((p) => (
            <Chip key={p} active={filter.period === p} onClick={() => setFilter((f) => ({ ...f, period: p }))} testId={`period-${p}`}>
              {t(`board.period.${p}`)}
            </Chip>
          ))}
        </div>
        <div role="group" aria-label={t('board.statusLabel')} className="flex flex-wrap gap-2">
          {BOARD_STATUSES.map((s) => (
            <Chip
              key={s}
              active={filter.statuses.includes(s)}
              color={STATUS_COLORS[s]}
              onClick={() => setFilter((f) => ({ ...f, statuses: toggle(f.statuses, s as BoardStatus) }))}
              testId={`filter-status-${s}`}
            >
              {t(`board.status.${s}`)}
            </Chip>
          ))}
        </div>
        <div role="group" aria-label={t('board.kindLabel')} className="flex flex-wrap gap-2">
          {BOARD_KINDS.map((k) => (
            <Chip
              key={k}
              active={filter.kinds.includes(k)}
              onClick={() => setFilter((f) => ({ ...f, kinds: toggle(f.kinds, k as BoardKind) }))}
              testId={`filter-kind-${k}`}
            >
              {t(`board.kind.${k}`)}
            </Chip>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400" data-testid="board-empty">
          {t('board.empty')}
        </p>
      ) : (
        <ul className="space-y-2" data-testid="board-list">
          {visible.map((e) => (
            <li
              key={e.key}
              data-status={e.status}
              data-kind={e.kind}
              className="flex items-start gap-3 rounded-xl border-s-4 bg-slate-50 p-3 text-sm dark:bg-slate-800/60"
              style={{ borderInlineStartColor: STATUS_COLORS[e.status] }}
            >
              <div className="min-w-0 flex-1">
                <p className={e.status === 'cancelled' ? 'text-slate-500 line-through dark:text-slate-400' : ''}>{e.task.customText ?? t(`tasks.${e.task.id}`)}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {e.kind === 'weekly' ? t('board.weekOf', { date: day(e.dateKey) }) : day(e.dateKey)} · {t(`board.kind.${e.kind}`)}
                  {e.level !== null && ` · L${e.level}`} · +{e.xp} XP
                </p>
              </div>
              <span
                className="shrink-0 rounded-full px-2 py-0.5 text-xs font-medium text-white"
                style={{ backgroundColor: STATUS_CHIP_COLORS[e.status] }}
              >
                {t(`board.status.${e.status}`)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
