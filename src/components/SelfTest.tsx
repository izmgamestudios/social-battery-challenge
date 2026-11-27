// src/components/SelfTest.tsx
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getLevel } from '../domain/levels';
import { ANSWER_VALUES, SELF_TEST_QUESTIONS, type SelfTestResult, type SelfTestTrendPoint } from '../domain/selfTest';

interface SelfTestProps {
  /** This week's saved result, if any. */
  result: SelfTestResult | undefined;
  trend: SelfTestTrendPoint[];
  onSubmit: (answers: number[]) => void;
  /** Moves the check-in slider; the person still saves it themselves. */
  onUse: (value: number) => void;
}

const card = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900';

export function SelfTest({ result, trend, onSubmit, onUse }: SelfTestProps) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [answers, setAnswers] = useState<Array<number | null>>(() => SELF_TEST_QUESTIONS.map(() => null));
  const [usedValue, setUsedValue] = useState<number | null>(null);

  const showForm = !result || editing;
  const answered = answers.filter((a) => a !== null).length;
  const complete = answered === SELF_TEST_QUESTIONS.length;

  const setAnswer = (index: number, value: number) =>
    setAnswers((prev) => prev.map((a, i) => (i === index ? value : a)));

  const submit = () => {
    if (!complete) return;
    onSubmit(answers as number[]);
    setEditing(false);
    setUsedValue(null);
  };

  const retake = () => {
    setAnswers(result ? [...result.answers] : SELF_TEST_QUESTIONS.map(() => null));
    setEditing(true);
    setUsedValue(null);
  };

  const levelLabel = (value: number) => {
    const level = getLevel(value);
    return `L${level.id} · ${t(`levels.l${level.id}`)}`;
  };

  return (
    <section className={card} aria-labelledby="selftest-title" data-testid="self-test">
      <h2 id="selftest-title" className="font-semibold">
        {t('selfTest.title')}
      </h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t('selfTest.intro')}</p>

      {showForm ? (
        <form
          className="mt-4 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          {SELF_TEST_QUESTIONS.map((q, qi) => (
            <fieldset key={q} data-testid={`selftest-q-${q}`}>
              <legend className="mb-2 text-sm font-medium">
                {qi + 1}. {t(`selfTest.questions.${q}`)}
              </legend>
              <div className="grid grid-cols-5 gap-1">
                {ANSWER_VALUES.map((v) => {
                  const checked = answers[qi] === v;
                  return (
                    <label
                      key={v}
                      className={`flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-1 py-2 text-center text-sm leading-tight sm:text-xs transition focus-within:ring-2 focus-within:ring-sky-400 ${
                        checked
                          ? 'border-sky-600 bg-sky-700 font-semibold text-white'
                          : 'border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`selftest-${q}`}
                        value={v}
                        checked={checked}
                        onChange={() => setAnswer(qi, v)}
                        className="sr-only"
                      />
                      {/* Phones show 1–5 with the scale ends below; the label stays readable for screen readers. */}
                      <span className="font-semibold sm:hidden" aria-hidden="true">
                        {v + 1}
                      </span>
                      <span className="sr-only sm:not-sr-only">{t(`selfTest.answers.${v}`)}</span>
                    </label>
                  );
                })}
              </div>
              <p className="mt-1 flex justify-between text-[11px] text-slate-500 sm:hidden dark:text-slate-400" aria-hidden="true">
                <span>1 · {t('selfTest.answers.0')}</span>
                <span>5 · {t(`selfTest.answers.${ANSWER_VALUES.length - 1}`)}</span>
              </p>
            </fieldset>
          ))}
          <p className="text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
            {t('selfTest.progress', { done: answered, total: SELF_TEST_QUESTIONS.length })}
          </p>
          <button
            type="submit"
            disabled={!complete}
            data-testid="selftest-submit"
            className="w-full rounded-xl bg-sky-700 px-4 py-3 font-semibold text-white transition hover:bg-sky-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800"
          >
            {t('selfTest.submit')}
          </button>
        </form>
      ) : (
        <div className="mt-4 space-y-3">
          <p className="text-lg font-semibold" data-testid="selftest-result">
            {t('selfTest.result', { value: result.suggested, level: levelLabel(result.suggested) })}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300">{t('selfTest.resultHint')}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              data-testid="selftest-use"
              onClick={() => {
                onUse(result.suggested);
                setUsedValue(result.suggested);
              }}
              className="rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              {t('selfTest.use', { value: result.suggested })}
            </button>
            <button
              type="button"
              data-testid="selftest-retake"
              onClick={retake}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              {t('selfTest.retake')}
            </button>
          </div>
          {usedValue !== null && (
            <p className="text-sm text-emerald-700 dark:text-emerald-400" role="status" data-testid="selftest-used">
              {t('selfTest.used', { value: usedValue })}
            </p>
          )}
        </div>
      )}

      <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">{t('selfTest.scope')}</p>

      {trend.some((p) => p.suggested !== null) && (
        <div className="mt-4" data-testid="selftest-trend">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t('selfTest.trend')}</h3>
          <ul className="grid grid-cols-4 items-end gap-2">
            {trend.map((p) => (
              <li key={p.weekKey} className="text-center">
                <div className="flex h-16 items-end justify-center rounded bg-slate-100 dark:bg-slate-800" aria-hidden="true">
                  {p.suggested !== null && (
                    <div
                      className="w-full rounded"
                      style={{ height: `${p.suggested}%`, backgroundColor: getLevel(p.suggested).color }}
                    />
                  )}
                </div>
                <p className="mt-1 text-xs font-semibold tabular-nums">{p.suggested !== null ? `${p.suggested}%` : t('selfTest.noData')}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">{t('selfTest.weekOf', { date: p.weekKey.slice(5) })}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
