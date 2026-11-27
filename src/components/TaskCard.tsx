// src/components/TaskCard.tsx
import { useTranslation } from 'react-i18next';
import { TASK_XP, type Task } from '../domain/tasks';

interface Props {
  heading: string;
  task: Task;
  done: boolean;
  onComplete: (taskId: string) => void;
}

export function TaskCard({ heading, task, done, onComplete }: Props) {
  const { t } = useTranslation();

  return (
    <article
      data-testid={`task-${task.id}`}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{heading}</h3>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium dark:bg-slate-800">
          {t(`taskTypes.${task.type}`)} · {t('task.xp', { count: TASK_XP[task.type] })}
        </span>
      </div>
      <p className={`text-lg ${done ? 'text-slate-400 line-through' : ''}`}>{task.customText ?? t(`tasks.${task.id}`)}</p>
      {task.customText && (
        <span className="mt-1 inline-block rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-800 dark:bg-violet-900/50 dark:text-violet-200">
          {t('suggest.mineChip')}
        </span>
      )}
      <button
        type="button"
        onClick={() => onComplete(task.id)}
        disabled={done}
        className="mt-4 w-full rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-default disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800"
      >
        {done ? `✓ ${t('task.done')}` : t('task.markDone')}
      </button>
    </article>
  );
}
