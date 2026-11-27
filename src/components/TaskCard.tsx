// src/components/TaskCard.tsx
import { useTranslation } from 'react-i18next';
import { taskXp, type Task } from '../domain/tasks';
import { Credit } from './Credit';

interface Props {
  heading: string;
  task: Task;
  done: boolean;
  onComplete: (taskId: string) => void;
  cancelled?: boolean;
  /** Toggles cancel/restore. Omit to hide the button. */
  onCancel?: (taskId: string) => void;
  multiplier?: number;
  hint?: string;
  accent?: string;
}

export function TaskCard({ heading, task, done, onComplete, cancelled = false, onCancel, multiplier = 1, hint, accent }: Props) {
  const { t } = useTranslation();

  return (
    <article
      data-testid={`task-${task.id}`}
      data-status={done ? 'done' : cancelled ? 'cancelled' : 'todo'}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      style={accent ? { borderInlineStartWidth: 4, borderInlineStartColor: accent } : undefined}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{heading}</h3>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium dark:bg-slate-800">
          {t(`taskTypes.${task.type}`)} · {t('task.xp', { count: Math.round(taskXp(task) * multiplier) })}
        </span>
      </div>
      {hint && <p className="mb-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      <p className={`text-lg ${done || cancelled ? 'text-slate-500 line-through dark:text-slate-400' : ''}`}>{task.customText ?? t(`tasks.${task.id}`)}</p>
      {task.customText && (
        <span className="mt-1 inline-block rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-800 dark:bg-violet-900/50 dark:text-violet-200">
          {t('suggest.mineChip')}
        </span>
      )}
      {task.suggestedBy && <Credit handle={task.suggestedBy} className="mt-1" />}
      {cancelled && <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('layers.cancelled')}</p>}
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => onComplete(task.id)}
          disabled={done}
          className="min-h-12 flex-1 rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white transition hover:bg-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-default disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800"
        >
          {done ? `✓ ${t('task.done')}` : t('task.markDone')}
        </button>
        {onCancel && !done && (
          <button
            type="button"
            onClick={() => onCancel(task.id)}
            data-testid={`cancel-${task.id}`}
            className="min-h-12 rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {cancelled ? t('layers.restore') : t('layers.cancel')}
          </button>
        )}
      </div>
    </article>
  );
}
