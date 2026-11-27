// src/components/SuggestTask.tsx
import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CUSTOM_LEVELS,
  CUSTOM_MAX_LENGTH,
  CUSTOM_TYPES,
  createCustomId,
  normalizeText,
  validateSuggestion,
  type CustomTask,
  type SuggestionError,
} from '../domain/customTasks';
import type { LevelId } from '../domain/levels';
import { buildSuggestionUrl } from '../domain/suggestionLink';
import type { TaskType } from '../domain/tasks';
import { toAppLanguage } from '../i18n';

interface Props {
  defaultLevel: LevelId;
  todayKey: string;
  existing: readonly CustomTask[];
  onAdd: (task: CustomTask) => void;
  onRemove: (id: string) => void;
}

const field =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-slate-700 dark:bg-slate-950';

export function SuggestTask({ defaultLevel, todayKey, existing, onAdd, onRemove }: Props) {
  const { t, i18n } = useTranslation();
  const ids = useId();
  const [text, setText] = useState('');
  const [level, setLevel] = useState<LevelId>(CUSTOM_LEVELS.includes(defaultLevel) ? defaultLevel : 2);
  const [type, setType] = useState<TaskType>('contact');
  const [error, setError] = useState<SuggestionError | null>(null);
  const [lastAdded, setLastAdded] = useState<CustomTask | null>(null);
  const [copied, setCopied] = useState(false);
  const language = toAppLanguage(i18n.resolvedLanguage);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const problem = validateSuggestion(text, level, type, existing);
    setError(problem);
    if (problem) return;
    const task: CustomTask = { id: createCustomId(Date.now()), text: normalizeText(text), level, type, createdAt: todayKey };
    onAdd(task);
    setLastAdded(task);
    setCopied(false);
    setText('');
  };

  const onCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      aria-labelledby={`${ids}-title`}
      data-testid="suggest-task"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div>
        <h2 id={`${ids}-title`} className="font-semibold">
          {t('suggest.title')}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">{t('suggest.intro')}</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('suggest.rules')}</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-3" noValidate>
        <div>
          <label htmlFor={`${ids}-text`} className="mb-1 flex justify-between text-sm font-medium">
            <span>{t('suggest.textLabel')}</span>
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400" aria-live="polite">
              {t('suggest.chars', { count: normalizeText(text).length, max: CUSTOM_MAX_LENGTH })}
            </span>
          </label>
          <textarea
            id={`${ids}-text`}
            data-testid="suggest-text"
            rows={2}
            maxLength={CUSTOM_MAX_LENGTH + 20}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError(null);
            }}
            placeholder={t('suggest.placeholder')}
            aria-invalid={error !== null}
            aria-describedby={error ? `${ids}-error` : undefined}
            className={field}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${ids}-level`} className="mb-1 block text-sm font-medium">
              {t('suggest.levelLabel')}
            </label>
            <select
              id={`${ids}-level`}
              data-testid="suggest-level"
              value={level}
              onChange={(e) => setLevel(Number(e.target.value) as LevelId)}
              className={field}
            >
              {CUSTOM_LEVELS.map((l) => (
                <option key={l} value={l}>
                  L{l} · {t(`levels.l${l}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${ids}-type`} className="mb-1 block text-sm font-medium">
              {t('suggest.typeLabel')}
            </label>
            <select
              id={`${ids}-type`}
              data-testid="suggest-type"
              value={type}
              onChange={(e) => setType(e.target.value as TaskType)}
              className={field}
            >
              {CUSTOM_TYPES.map((ty) => (
                <option key={ty} value={ty}>
                  {t(`taskTypes.${ty}`)}
                </option>
              ))}
            </select>
          </div>
        </div>
        {error && (
          <p id={`${ids}-error`} role="alert" data-testid="suggest-error" className="text-sm text-rose-700 dark:text-rose-400">
            {t(`suggest.errors.${error}`)}
          </p>
        )}
        <button
          type="submit"
          data-testid="suggest-add"
          className="w-full rounded-xl bg-violet-600 px-4 py-3 font-semibold text-white transition hover:bg-violet-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
        >
          {t('suggest.add')}
        </button>
      </form>

      {lastAdded && (
        <div className="space-y-2 rounded-xl bg-violet-50 p-4 text-sm dark:bg-violet-950/40" data-testid="suggest-added" role="status">
          <p className="font-medium">{t('suggest.added', { level: lastAdded.level })}</p>
          <a
            href={buildSuggestionUrl(lastAdded, language)}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="suggest-github"
            className="block font-semibold text-violet-800 underline underline-offset-4 dark:text-violet-300"
          >
            {t('suggest.send')}
          </a>
          <p className="text-xs text-slate-600 dark:text-slate-400">{t('suggest.sendHint')}</p>
          <button type="button" onClick={() => void onCopy(lastAdded.text)} className="text-xs font-medium underline underline-offset-4">
            {copied ? t('suggest.copied') : t('suggest.copy')}
          </button>
        </div>
      )}

      <div>
        <h3 className="mb-2 text-sm font-semibold">{t('suggest.mine')}</h3>
        {existing.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('suggest.empty')}</p>
        ) : (
          <ul className="space-y-2" data-testid="suggest-mine">
            {existing.map((task) => (
              <li key={task.id} className="flex items-start justify-between gap-3 text-sm">
                <span>
                  <span className="me-1 text-xs text-slate-500 dark:text-slate-400">L{task.level}</span>
                  {task.text}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(task.id)}
                  className="shrink-0 text-xs text-rose-700 underline underline-offset-2 dark:text-rose-400"
                  aria-label={`${t('suggest.remove')}: ${task.text}`}
                >
                  {t('suggest.remove')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
