// src/components/DataPanel.tsx
import { useRef, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { SaveReport } from '../domain/persistence';
import type { ProgressState } from '../domain/progress';
import {
  EXPORT_FORMATS,
  ImportFailure,
  importText,
  toCsv,
  toDocx,
  toHtml,
  toJson,
  toMarkdown,
  toSbctdz,
  toTxt,
  toXlsx,
  type ExportFormat,
} from '../export/formats';
import { toPdf } from '../export/pdf';
import { buildReport, type Translate } from '../export/report';
import { saveFile } from '../export/save';
import { toAppLanguage } from '../i18n';

interface Props {
  state: ProgressState;
  todayKey: string;
  saveReport: SaveReport | null;
  onImport: (state: ProgressState) => void;
}

const LABEL: Record<ExportFormat, string> = {
  sbctdz: '.sbctdz',
  json: 'JSON',
  csv: 'CSV',
  xlsx: 'Excel',
  pdf: 'PDF',
  docx: 'Word',
  html: 'HTML',
  md: 'Markdown',
  txt: 'TXT',
};

export function DataPanel({ state, todayKey, saveReport, onImport }: Props) {
  const { t, i18n } = useTranslation();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const [pending, setPending] = useState<ProgressState | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const tr = t as unknown as Translate;

  const build = async (format: ExportFormat): Promise<string | Uint8Array> => {
    const report = () => buildReport(state, tr, toAppLanguage(i18n.resolvedLanguage), todayKey);
    switch (format) {
      case 'sbctdz':
        return toSbctdz(state);
      case 'json':
        return toJson(state);
      case 'csv':
        return toCsv(report());
      case 'md':
        return toMarkdown(report());
      case 'txt':
        return toTxt(report());
      case 'html':
        return toHtml(report());
      case 'xlsx':
        return toXlsx(report());
      case 'docx':
        return toDocx(report());
      case 'pdf':
        return toPdf(report());
    }
  };

  const onExport = async (format: ExportFormat) => {
    setBusy(format);
    setMessage(null);
    try {
      const filename = `social-battery-${todayKey}.${format}`;
      const outcome = await saveFile(filename, await build(format));
      setMessage(
        outcome === 'saved' ? t('data.exported', { file: filename }) : outcome === 'declined' ? t('data.declined') : outcome === 'unsupported' ? t('data.unsupported') : t('data.failed'),
      );
    } catch {
      setMessage(t('data.failed'));
    } finally {
      setBusy(null);
    }
  };

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(await toSbctdz(state));
      setMessage(t('data.copied'));
    } catch {
      setMessage(t('data.failed'));
    }
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMessage(null);
    try {
      setPending(await importText(await file.text()));
    } catch (err) {
      setMessage(err instanceof ImportFailure ? t(`data.errors.${err.code}`) : t('data.errors.format'));
    }
  };

  const saveNote = saveReport?.tooLarge ? t('data.tooLarge') : saveReport?.target === 'cookie' ? t('data.savedCookie') : saveReport?.target === 'local' ? t('data.savedLocal') : null;

  return (
    <section
      aria-labelledby="data-title"
      data-testid="data-panel"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div>
        <h2 id="data-title" className="font-semibold">
          {t('data.title')}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">{t('data.intro')}</p>
        {saveNote && (
          <p className={`mt-1 text-xs ${saveReport?.tooLarge ? 'text-amber-700 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`} data-testid="save-note">
            {saveNote}
          </p>
        )}
      </div>

      <div>
        <h3 className="text-sm font-semibold">{t('data.exportTitle')}</h3>
        <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">{t('data.exportHint')}</p>
        <div className="flex flex-wrap gap-2">
          {EXPORT_FORMATS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => void onExport(f)}
              disabled={busy !== null}
              data-testid={`export-${f}`}
              className={`min-h-10 rounded-lg border px-3 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 disabled:opacity-50 ${
                f === 'sbctdz' ? 'border-violet-600 bg-violet-600 text-white hover:bg-violet-700' : 'border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800'
              }`}
            >
              {busy === f ? '…' : LABEL[f]}
            </button>
          ))}
          <button type="button" onClick={() => void onCopy()} className="min-h-10 rounded-lg px-3 text-sm underline underline-offset-4">
            {t('data.copySbctdz')}
          </button>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold">{t('data.importTitle')}</h3>
        <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">{t('data.importHint')}</p>
        <input ref={fileRef} type="file" accept=".sbctdz,.json,application/json,text/plain" onChange={(e) => void onFile(e)} className="sr-only" data-testid="import-input" id="import-input" />
        <label htmlFor="import-input" className="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-slate-300 px-3 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800">
          {t('data.importButton')}
        </label>
        {pending && (
          <div className="mt-3 space-y-2 rounded-xl bg-amber-50 p-3 text-sm dark:bg-amber-950/40" role="alertdialog" aria-label={t('data.confirmImport')} data-testid="import-confirm">
            <p className="font-medium">{t('data.confirmImport')}</p>
            <div className="flex gap-2">
              <button
                type="button"
                data-testid="import-yes"
                onClick={() => {
                  onImport(pending);
                  setPending(null);
                  setMessage(t('data.imported'));
                }}
                className="rounded-lg bg-amber-600 px-3 py-2 font-semibold text-white"
              >
                {t('data.confirmYes')}
              </button>
              <button type="button" onClick={() => setPending(null)} className="rounded-lg px-3 py-2 underline underline-offset-4">
                {t('data.confirmNo')}
              </button>
            </div>
          </div>
        )}
      </div>

      {message && (
        <p role="status" className="text-sm" data-testid="data-message">
          {message}
        </p>
      )}
    </section>
  );
}
