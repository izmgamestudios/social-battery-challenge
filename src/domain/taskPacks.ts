// src/domain/taskPacks.ts
// Community task packs live in /tasks/*.json so contributors can add tasks without
// touching TypeScript. Packs are bundled at build time; taskPacks.test.ts fails CI
// when a pack breaks a rule, using the same text checks as the in-app form.
import { CUSTOM_LEVELS, CUSTOM_TYPES, foldCase, normalizeText, validateTaskText } from './customTasks';
import type { LevelId } from './levels';
import type { Task, TaskType } from './tasks';

export interface PackTask {
  id: string;
  level: LevelId;
  type: TaskType;
  suggestedBy: string;
  issue?: number;
  text: { en: string; tr: string };
}

export interface LoadedPacks {
  tasks: PackTask[];
  featured: Record<string, string>;
  errors: string[];
}

const isDateKey = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);
const ID_RE = /^cm_[a-z0-9_]{2,40}$/;
const HANDLE_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const TASK_KEYS = new Set(['id', 'level', 'type', 'suggestedBy', 'issue', 'text']);

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Checks one task; returns problems as readable strings (empty when valid). */
export const checkPackTask = (raw: unknown, where: string): string[] => {
  if (!isRecord(raw)) return [`${where}: not an object`];
  const errors: string[] = [];
  for (const key of Object.keys(raw)) if (!TASK_KEYS.has(key)) errors.push(`${where}: unknown field "${key}"`);
  if (typeof raw.id !== 'string' || !ID_RE.test(raw.id)) errors.push(`${where}: id must match ${ID_RE}`);
  if (!CUSTOM_LEVELS.includes(raw.level as LevelId)) errors.push(`${where}: level must be 2–7`);
  if (!CUSTOM_TYPES.includes(raw.type as TaskType)) errors.push(`${where}: type must be one of ${CUSTOM_TYPES.join(', ')}`);
  if (typeof raw.suggestedBy !== 'string' || !HANDLE_RE.test(raw.suggestedBy)) errors.push(`${where}: suggestedBy must be a GitHub username`);
  if (raw.issue !== undefined && !(Number.isInteger(raw.issue) && (raw.issue as number) > 0)) errors.push(`${where}: issue must be a positive number`);
  if (!isRecord(raw.text)) {
    errors.push(`${where}: text needs "en" and "tr"`);
  } else {
    for (const lang of ['en', 'tr'] as const) {
      const value = raw.text[lang];
      if (typeof value !== 'string') {
        errors.push(`${where}: text.${lang} is missing`);
        continue;
      }
      if (normalizeText(value) !== value) errors.push(`${where}: text.${lang} has extra spaces`);
      const problem = validateTaskText(value);
      if (problem) errors.push(`${where}: text.${lang} is ${problem}`);
    }
  }
  return errors;
};

/** Merges every pack, dropping invalid or duplicate tasks and reporting why. */
export const loadPacks = (modules: Record<string, unknown>, builtInIds: ReadonlySet<string> = new Set()): LoadedPacks => {
  const tasks: PackTask[] = [];
  const featured: Record<string, string> = {};
  const errors: string[] = [];
  const seenIds = new Set<string>();
  const seenTexts = new Set<string>();

  for (const [file, pack] of Object.entries(modules).sort(([a], [b]) => a.localeCompare(b))) {
    const name = file.split('/').pop() ?? file;
    if (!isRecord(pack) || !Array.isArray(pack.tasks)) {
      errors.push(`${name}: needs a "tasks" array`);
      continue;
    }
    pack.tasks.forEach((raw, i) => {
      const where = `${name} tasks[${i}]`;
      const problems = checkPackTask(raw, where);
      if (problems.length === 0) {
        const task = raw as PackTask;
        const textKey = foldCase(task.text.en);
        if (seenIds.has(task.id) || builtInIds.has(task.id)) problems.push(`${where}: duplicate id ${task.id}`);
        else if (seenTexts.has(textKey)) problems.push(`${where}: duplicate text`);
        else {
          seenIds.add(task.id);
          seenTexts.add(textKey);
          tasks.push({ ...task, level: task.level as LevelId });
        }
      }
      errors.push(...problems);
    });
    if (pack.featured !== undefined) {
      if (!isRecord(pack.featured)) {
        errors.push(`${name}: featured must be an object`);
      } else {
        for (const [week, id] of Object.entries(pack.featured)) featured[week] = String(id);
      }
    }
  }

  for (const [week, id] of Object.entries(featured)) {
    const isMonday = isDateKey(week) && new Date(`${week}T00:00:00Z`).getUTCDay() === 1;
    if (!isMonday) errors.push(`featured: ${week} is not a Monday (YYYY-MM-DD)`);
    if (!seenIds.has(id)) errors.push(`featured: ${week} points to unknown task ${id}`);
    if (!isMonday || !seenIds.has(id)) delete featured[week];
  }

  return { tasks, featured, errors };
};

export const packTaskToTask = (p: PackTask): Task => ({ id: p.id, type: p.type, levels: [p.level], suggestedBy: p.suggestedBy });

/** Translation entries for `tasks.<id>`, merged into i18n at start-up. */
export const packTexts = (tasks: readonly PackTask[], lang: 'en' | 'tr'): Record<string, string> =>
  Object.fromEntries(tasks.map((t) => [t.id, t.text[lang]]));

const modules = import.meta.glob(['../../tasks/*.json', '!../../tasks/schema.json'], { eager: true, import: 'default' });

export const PACKS: LoadedPacks = loadPacks(modules);
export const COMMUNITY_TASKS: readonly Task[] = PACKS.tasks.map(packTaskToTask);
export const COMMUNITY_FEATURED: Readonly<Record<string, string>> = PACKS.featured;
