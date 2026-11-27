// src/components/LevelMap.tsx
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getComfortSteps } from '../domain/comfort';
import { getLadderStep } from '../domain/ladder';
import { LEVELS, type Level, type LevelId } from '../domain/levels';
import { COMMUNITY_TASKS, LEVEL_POOL, MAIN_TASKS, TASK_XP, type Task } from '../domain/tasks';
import { Credit } from './Credit';

interface Props {
  current: LevelId;
  unlocked: LevelId;
  custom?: readonly Task[];
}

const LockIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);

function LevelHeader({ level, here, customCount = 0 }: { level: Level; here: boolean; customCount?: number }) {
  const { t } = useTranslation();
  const step = getLadderStep(level.id);
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: level.color }} />
      <span className="font-semibold">
        L{level.id} · {t(`levels.l${level.id}`)}
      </span>
      <span className="text-xs text-slate-500 dark:text-slate-400">
        {level.min}–{Math.min(level.max, 100)}% · {t(step.isCap ? 'ladder.dailyCap' : 'ladder.daily', { count: step.dailyMinutes })}
        {level.id >= 2 && ` · ${t('ladder.taskCount', { count: LEVEL_POOL.filter((task) => task.levels.includes(level.id)).length + customCount })}`}
      </span>
      {here && (
        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-800 dark:bg-sky-900/50 dark:text-sky-200">
          {t('ladder.here')}
        </span>
      )}
    </div>
  );
}

const PREVIEW_COUNT = 6;

function LevelItems({ id, preview = false, custom = [] }: { id: LevelId; preview?: boolean; custom?: readonly Task[] }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  if (id < 2) {
    return (
      <>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{t('ladder.comfortTitle')}</p>
        <ul className="space-y-1.5 text-sm">
          {getComfortSteps(id).map((s) => (
            <li key={s.id}>{t(`comfort.steps.${s.id}`)}</li>
          ))}
        </ul>
      </>
    );
  }
  // The user's own tasks first, then community tasks, so both are easy to find.
  const tasks = [...custom, ...COMMUNITY_TASKS, ...MAIN_TASKS].filter((task) => task.levels.includes(id));
  const visible = preview || expanded ? tasks : tasks.slice(0, PREVIEW_COUNT);
  return (
    <>
      <ul className="space-y-2 text-sm" data-testid={`level-${id}-tasks`}>
        {visible.map((task) => (
          <li key={task.id} className="flex items-start justify-between gap-3">
            <span>
              {task.customText ?? t(`tasks.${task.id}`)}
              {task.suggestedBy && <Credit handle={task.suggestedBy} className="ms-2" />}
              {task.customText && (
                <span className="ms-2 rounded-full bg-violet-100 px-1.5 py-0.5 text-[11px] font-medium text-violet-800 dark:bg-violet-900/50 dark:text-violet-200">
                  {t('suggest.mineChip')}
                </span>
              )}
            </span>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-xs dark:bg-slate-800">
              {t(`taskTypes.${task.type}`)} · {t('task.xp', { count: TASK_XP[task.type] })}
            </span>
          </li>
        ))}
      </ul>
      {!preview && tasks.length > PREVIEW_COUNT && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          data-testid={`level-${id}-toggle`}
          className="mt-3 text-sm font-medium text-sky-700 underline-offset-4 hover:underline dark:text-sky-400"
        >
          {expanded ? t('ladder.showLess') : t('ladder.showAll', { count: tasks.length })}
        </button>
      )}
    </>
  );
}

export function LevelMap({ current, unlocked, custom = [] }: Props) {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="ladder-title"
      data-testid="level-map"
      className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div>
        <h2 id="ladder-title" className="font-semibold">
          {t('ladder.title')}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">{t('ladder.intro')}</p>
      </div>
      <ol className="space-y-3">
        {LEVELS.map((level) => {
          const locked = level.id > unlocked;
          const here = level.id === current;
          if (locked) {
            return (
              <li
                key={level.id}
                data-testid={`level-${level.id}`}
                data-locked="true"
                className="overflow-hidden rounded-xl border border-dashed border-slate-300 p-4 dark:border-slate-700"
              >
                <LevelHeader level={level} here={false} />
                <div className="relative mt-3 min-h-28">
                  <div className="pointer-events-none max-h-28 select-none overflow-hidden blur-[5px]" aria-hidden="true" inert>
                    <LevelItems id={level.id} preview />
                  </div>
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-lg bg-white/60 px-4 text-center text-slate-700 dark:bg-slate-900/60 dark:text-slate-200">
                    <LockIcon />
                    <p className="text-sm font-semibold">{t('ladder.locked')}</p>
                    <p className="text-xs">{t('ladder.unlockHint')}</p>
                  </div>
                </div>
              </li>
            );
          }
          return (
            <li key={level.id} data-testid={`level-${level.id}`} data-locked="false">
              <details
                open={here}
                className={`rounded-xl border p-4 ${here ? 'border-sky-300 dark:border-sky-700' : 'border-slate-200 dark:border-slate-800'}`}
              >
                <summary className="cursor-pointer list-none">
                  <LevelHeader level={level} here={here} customCount={custom.filter((c) => c.levels.includes(level.id)).length} />
                </summary>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{t(`levelDesc.l${level.id}`)}</p>
                <div className="mt-3">
                  <LevelItems id={level.id} custom={custom} />
                </div>
              </details>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
