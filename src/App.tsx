// src/App.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BatteryGauge } from './components/BatteryGauge';
import { DataPanel } from './components/DataPanel';
import { GrowthPanel } from './components/GrowthPanel';
import { TaskBoard } from './components/TaskBoard';
import { History } from './components/History';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { AscentPlan } from './components/AscentPlan';
import { ComfortKit } from './components/ComfortKit';
import { LevelMap } from './components/LevelMap';
import { SafetyScreen } from './components/SafetyScreen';
import { SuggestTask } from './components/SuggestTask';
import { TaskCard } from './components/TaskCard';
import { buildBoard } from './domain/board';
import { getLevelProgressReport } from './domain/growth';
import { getLadderStep } from './domain/ladder';
import { clearAll, loadFromCookies, persist, pickNewer, type SaveReport } from './domain/persistence';
import { clampBattery, getLevel, type LevelId } from './domain/levels';
import {
  applyCheckin,
  completeTask,
  addCustomTask,
  computeBadges,
  customTasksAsTasks,
  createInitialState,
  getJourney,
  getRecentCheckins,
  isDoneInWeek,
  isTaskCancelled,
  isTaskDone,
  toggleCancel,
  addDays,
  weekStartKey,
  removeCustomTask,
  toDateKey,
  unlockLevel,
  type ProgressState,
} from './domain/progress';
import { canvasToPngBlob, drawShareCard } from './domain/shareCard';
import { loadState } from './domain/storage';
import { planToday, syncToday } from './domain/today';
import { WEEKLY_MULTIPLIER } from './domain/tasks';

interface AppProps {
  /** Injectable clock for tests. */
  now?: () => Date;
}

const card = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900';

export default function App({ now = () => new Date() }: AppProps) {
  const { t } = useTranslation();
  const [state, setRawState] = useState<ProgressState>(() => loadState());
  const [saveReport, setSaveReport] = useState<SaveReport | null>(null);
  /** Every real change gets a timestamp, so cookie and local copies can be compared. */
  const todayKey = toDateKey(now());
  const setState = (fn: (s: ProgressState) => ProgressState) =>
    setRawState((s) => {
      // Every change also records today's plan, so the task board matches the screen.
      const next = syncToday(fn(s), todayKey);
      return next === s ? s : { ...next, savedAt: Date.now() };
    });
  const todayValue = state.checkins[todayKey];
  const hasCheckedIn = typeof todayValue === 'number';

  const lastValue = state.lastCheckin ? state.checkins[state.lastCheckin] : undefined;
  const [draft, setDraft] = useState<number>(() => todayValue ?? lastValue ?? 50);
  const [confirmReset, setConfirmReset] = useState(false);
  const [cardUrl, setCardUrl] = useState<string | null>(null);
  const cardUrlRef = useRef<string | null>(null);

  const replaceCardUrl = (next: string | null) => {
    if (cardUrlRef.current) URL.revokeObjectURL(cardUrlRef.current);
    cardUrlRef.current = next;
    setCardUrl(next);
  };

  useEffect(() => () => {
    if (cardUrlRef.current) URL.revokeObjectURL(cardUrlRef.current);
  }, []);

  // Cookies are the primary store; pick them up if they are newer than the local copy.
  useEffect(() => {
    let alive = true;
    void loadFromCookies().then((fromCookie) => {
      if (alive && fromCookie) setRawState((s) => pickNewer(s, fromCookie));
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    void persist(state).then((report) => {
      if (alive) setSaveReport(report);
    });
    return () => {
      alive = false;
    };
  }, [state]);

  const plan = useMemo(() => planToday(state, todayKey), [state, todayKey]);
  const level = plan?.level ?? null;
  const daily = plan?.daily ?? null;
  const progress = plan?.progress ?? null;
  const stretch = plan?.stretch ?? null;
  const weekKey = plan?.weekKey ?? weekStartKey(todayKey);
  const weeklyTask = plan?.weekly ?? null;
  const levelTask = plan?.levelTask ?? null;
  const customTasks = useMemo(() => customTasksAsTasks(state), [state]);
  const weeklyDone = weeklyTask ? isDoneInWeek(state, weekKey, weeklyTask.id) : false;
  const weeklyCancelledDay = weeklyTask
    ? (Array.from({ length: 7 }, (_, i) => addDays(weekKey, i)).find((d) => isTaskCancelled(state, d, weeklyTask.id)) ?? null)
    : null;
  const badges = computeBadges(state);
  const unlocked = (level ? Math.max(state.unlockedLevel, level.id) : state.unlockedLevel) as LevelId;
  const ladderStep = level ? getLadderStep(level.id) : null;
  const journey = getJourney(state);
  const isDirty = !hasCheckedIn || draft !== todayValue;

  const support = plan?.support ?? false;
  const board = useMemo(() => buildBoard(state, todayKey, level?.id ?? null, customTasks), [state, todayKey, level, customTasks]);
  const growth = useMemo(() => (level && level.id >= 2 ? getLevelProgressReport(state, level.id, todayKey) : null), [state, level, todayKey]);

  const onSave = () => setState((s) => applyCheckin(s, todayKey, draft));
  const onCancel = (taskId: string) => setState((s) => toggleCancel(s, todayKey, taskId));
  const onCompleteWeekly = (taskId: string) => setState((s) => completeTask(s, todayKey, taskId, { multiplier: WEEKLY_MULTIPLIER }));
  const onComplete = (taskId: string) => setState((s) => completeTask(s, todayKey, taskId));
  const onCompleteStretch = (taskId: string) =>
    setState((s) => {
      const next = completeTask(s, todayKey, taskId, { stretch: true });
      // A finished stretch task is the level-up: the next level stays unlocked from now on.
      return progress?.next != null && next !== s ? unlockLevel(next, progress.next) : next;
    });

  const onReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    clearAll();
    setRawState(createInitialState());
    setDraft(50);
    setConfirmReset(false);
  };

  const onShare = async () => {
    if (!journey || !hasCheckedIn || !level) return;
    const headline =
      journey.days > 1
        ? t('share.journey', { from: journey.from, to: journey.to, count: journey.days })
        : t('share.single', { value: todayValue });
    const canvas = document.createElement('canvas');
    drawShareCard(canvas, {
      title: t('app.title'),
      headline,
      levelLabel: t('battery.level', { id: level.id, name: t(`levels.l${level.id}`) }),
      hashtag: t('share.hashtag'),
      battery: todayValue,
      color: level.color,
    });
    // Embedded frames block downloads and the share sheet, so we always show the image
    // itself: people can press-and-hold to save it, and the link works when self-hosted.
    const blob = await canvasToPngBlob(canvas);
    replaceCardUrl(URL.createObjectURL(blob));
  };

  return (
    <div className="mx-auto max-w-xl space-y-5 px-4 py-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t('app.title')}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">{t('app.tagline')}</p>
        </div>
        <LanguageSwitcher />
      </header>

      <section className={card} aria-labelledby="checkin-title">
        <h2 id="checkin-title" className="mb-4 text-center font-semibold">
          {t('checkin.question')}
        </h2>
        <BatteryGauge value={draft} />
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={draft}
          onChange={(e) => setDraft(clampBattery(Number(e.target.value)))}
          aria-label={t('checkin.sliderLabel')}
          data-testid="battery-slider"
          className="mt-4 w-full"
          style={{ accentColor: getLevel(draft).color }}
        />
        <button
          type="button"
          onClick={onSave}
          disabled={!isDirty}
          data-testid="save-checkin"
          className="mt-4 w-full rounded-xl bg-sky-600 px-4 py-3 font-semibold text-white transition hover:bg-sky-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800"
        >
          {!isDirty ? `✓ ${t('checkin.saved')}` : hasCheckedIn ? t('checkin.update') : t('checkin.save')}
        </button>
      </section>

      {!hasCheckedIn && (
        <p className="text-center text-sm text-slate-600 dark:text-slate-300" data-testid="task-locked">
          {t('task.locked')}
        </p>
      )}

      {support && level && (
        <>
          <SafetyScreen />
          <ComfortKit level={level.id} />
        </>
      )}

      {ladderStep && !support && (
        <p className="text-center text-sm font-medium" data-testid="time-budget">
          {t(ladderStep.isCap ? 'today.budgetCap' : 'today.budget', { count: ladderStep.dailyMinutes })}
        </p>
      )}

      {daily && (
        <div className="space-y-4">
          <TaskCard
            heading={t('task.today')}
            task={daily.main}
            done={isTaskDone(state, todayKey, daily.main.id)}
            cancelled={isTaskCancelled(state, todayKey, daily.main.id)}
            onComplete={onComplete}
            onCancel={onCancel}
          />
          <TaskCard
            heading={t('task.recharge')}
            task={daily.recharge}
            done={isTaskDone(state, todayKey, daily.recharge.id)}
            cancelled={isTaskCancelled(state, todayKey, daily.recharge.id)}
            onComplete={onComplete}
            onCancel={onCancel}
          />
          {stretch && (
            <TaskCard
              heading={t('task.stretch')}
              task={stretch}
              done={isTaskDone(state, todayKey, stretch.id)}
              cancelled={isTaskCancelled(state, todayKey, stretch.id)}
              onComplete={onCompleteStretch}
              onCancel={onCancel}
            />
          )}
          {weeklyTask && (
            <div data-testid="weekly-card">
              <TaskCard
                heading={t('layers.weekly')}
                hint={t('layers.weeklyHint')}
                task={weeklyTask}
                done={weeklyDone}
                cancelled={weeklyCancelledDay !== null}
                onComplete={onCompleteWeekly}
                onCancel={(id) => setState((s) => toggleCancel(s, weeklyCancelledDay ?? todayKey, id))}
                multiplier={WEEKLY_MULTIPLIER}
                accent="#7c3aed"
              />
            </div>
          )}
          {levelTask && (
            <div data-testid="level-task-card">
              <TaskCard
                heading={t('layers.level')}
                hint={t('layers.levelHint')}
                task={levelTask}
                done={state.levelTasksDone.includes(levelTask.levels[0])}
                onComplete={onComplete}
                accent={level?.color}
              />
            </div>
          )}
        </div>
      )}

      {progress && (
        <section className={card} aria-labelledby="levelup-title" data-testid="level-progress">
          {progress.next === null ? (
            <p className="text-sm text-slate-600 dark:text-slate-300">{t('levelUp.top')}</p>
          ) : (
            <>
              <h2 id="levelup-title" className="font-semibold">
                {t('levelUp.title', { name: t(`levels.l${progress.next}`) })}
              </h2>
              <div
                className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={progress.required}
                aria-valuenow={progress.done}
              >
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${(progress.done / progress.required) * 100}%` }}
                />
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300" data-testid="level-progress-text">
                {progress.ready ? t('levelUp.ready') : t('levelUp.progress', { done: progress.done, required: progress.required })}
              </p>
            </>
          )}
        </section>
      )}

      {level && !support && level.id >= 2 && <GrowthPanel level={level.id} report={growth} />}

      <section className={`${card} grid grid-cols-3 gap-2 text-center`} data-testid="stats">
        <div>
          <p className="text-2xl font-bold tabular-nums" data-testid="stat-xp">
            {state.xp}
          </p>
          <p className="text-xs uppercase text-slate-500 dark:text-slate-400">{t('stats.xp')}</p>
        </div>
        <div>
          <p className="text-2xl font-bold tabular-nums" data-testid="stat-streak">
            {t('stats.streakDays', { count: state.streak })}
          </p>
          <p className="text-xs uppercase text-slate-500 dark:text-slate-400">{t('stats.streak')}</p>
        </div>
        <div>
          <p className="text-2xl font-bold tabular-nums">{t('stats.streakDays', { count: state.bestStreak })}</p>
          <p className="text-xs uppercase text-slate-500 dark:text-slate-400">{t('stats.best')}</p>
        </div>
        <p className="col-span-3 text-xs text-slate-500 dark:text-slate-400">{t('stats.freezeHint')}</p>
      </section>

      <section className={card} aria-labelledby="badges-title">
        <h2 id="badges-title" className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {t('badges.title')}
        </h2>
        {badges.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-300">{t('badges.none')}</p>
        ) : (
          <ul className="flex flex-wrap gap-2" data-testid="badges">
            {badges.map((b) => (
              <li key={b} className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                {t(`badges.${b}`)}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={card}>
        <History points={getRecentCheckins(state, todayKey)} />
      </section>

      {!support && board.length > 0 && <TaskBoard entries={board} todayKey={todayKey} />}

      <section className={`${card} space-y-3`}>
        <button
          type="button"
          onClick={() => void onShare()}
          disabled={!hasCheckedIn}
          data-testid="share-button"
          className="w-full rounded-xl border border-slate-300 px-4 py-3 font-semibold transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          {t('share.button')}
        </button>
        {!hasCheckedIn && <p className="text-center text-xs text-slate-500 dark:text-slate-400">{t('share.needCheckin')}</p>}
        {cardUrl && (
          <figure className="space-y-2 text-center" data-testid="share-preview">
            <img src={cardUrl} alt={t('share.previewAlt')} className="mx-auto w-48 rounded-xl shadow-md" />
            <figcaption className="text-xs text-slate-500 dark:text-slate-400">{t('share.saveHint')}</figcaption>
            <div className="flex justify-center gap-4 text-sm font-medium">
              <a href={cardUrl} download={`social-battery-${todayKey}.png`} className="text-sky-700 underline-offset-4 hover:underline dark:text-sky-400" data-testid="share-download">
                {t('share.download')}
              </a>
              <button type="button" onClick={() => replaceCardUrl(null)} className="text-slate-600 underline-offset-4 hover:underline dark:text-slate-300">
                {t('share.close')}
              </button>
            </div>
          </figure>
        )}
      </section>

      {level && !support && (
        <>
          <AscentPlan current={level.id} todayKey={todayKey} />
          <LevelMap current={level.id} unlocked={unlocked} custom={customTasks} />
          <SuggestTask
            defaultLevel={level.id}
            todayKey={todayKey}
            existing={state.customTasks}
            onAdd={(task) => setState((s) => addCustomTask(s, task))}
            onRemove={(id) => setState((s) => removeCustomTask(s, id))}
          />
        </>
      )}

      <DataPanel state={state} todayKey={todayKey} saveReport={saveReport} onImport={(next) => setState(() => next)} />

      <footer className="space-y-3 pb-6 text-center text-xs text-slate-500 dark:text-slate-400">
        <p>{t('app.disclaimer')}</p>
        <button type="button" onClick={onReset} data-testid="reset" className="underline underline-offset-4">
          {confirmReset ? t('reset.confirm') : t('reset.button')}
        </button>
      </footer>
    </div>
  );
}
