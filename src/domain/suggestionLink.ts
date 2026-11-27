// src/domain/suggestionLink.ts
import { REPO_URL } from '../config';
import type { CustomTask } from './customTasks';

/**
 * Prefilled GitHub issue for a community task suggestion. Query keys match the
 * field ids in .github/ISSUE_TEMPLATE/task_suggestion.yml, so GitHub fills the form.
 * Nothing is sent until the person reviews it and presses "Submit" on GitHub.
 */
export const buildSuggestionUrl = (task: Pick<CustomTask, 'text' | 'level' | 'type'>, language: 'en' | 'tr'): string => {
  const params = new URLSearchParams({
    template: 'task_suggestion.yml',
    title: `[Task] L${task.level}: ${task.text.slice(0, 60)}`,
    labels: 'task-suggestion',
    task: task.text,
    level: `L${task.level}`,
    type: task.type,
    language: language === 'tr' ? 'Türkçe' : 'English',
  });
  return `${REPO_URL}/issues/new?${params.toString()}`;
};
