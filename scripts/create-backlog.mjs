// scripts/create-backlog.mjs
// Creates labels, milestones (sprints) and issues from docs/backlog.json.
// Idempotent: anything that already exists (same name/title) is skipped.
//
// Usage:
//   GITHUB_TOKEN=<token with repo scope> node scripts/create-backlog.mjs [--dry-run]
//   GITHUB_REPOSITORY=owner/repo overrides the repo read from package.json.

import { readFile } from 'node:fs/promises';

const dryRun = process.argv.includes('--dry-run');
const token = process.env.GITHUB_TOKEN;
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const repo =
  process.env.GITHUB_REPOSITORY ??
  pkg.repository?.url?.match(/github\.com[/:]([^/]+\/[^/.]+)(\.git)?$/)?.[1];

if (!repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) {
  console.error('Could not determine the repository. Set GITHUB_REPOSITORY=owner/repo.');
  process.exit(1);
}
if (!token && !dryRun) {
  console.error('Set GITHUB_TOKEN (repo scope), or run with --dry-run.');
  process.exit(1);
}

const backlog = JSON.parse(await readFile(new URL('../docs/backlog.json', import.meta.url), 'utf8'));
const API = `https://api.github.com/repos/${repo}`;

async function gh(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${method} ${path} → ${res.status}: ${text.slice(0, 300)}`);
  }
  return res.status === 204 ? null : res.json();
}

async function listAll(path) {
  const items = [];
  for (let page = 1; page < 50; page += 1) {
    const sep = path.includes('?') ? '&' : '?';
    const batch = await gh(`${path}${sep}per_page=100&page=${page}`);
    items.push(...batch);
    if (batch.length < 100) break;
  }
  return items;
}

const log = (action, what) => console.log(`${dryRun ? '[dry-run] ' : ''}${action.padEnd(8)} ${what}`);

const existingLabels = dryRun ? [] : await listAll('/labels');
for (const label of backlog.labels) {
  if (existingLabels.some((l) => l.name.toLowerCase() === label.name.toLowerCase())) {
    log('skip', `label ${label.name}`);
    continue;
  }
  log('create', `label ${label.name}`);
  if (!dryRun) await gh('/labels', { method: 'POST', body: label });
}

const existingMilestones = dryRun ? [] : await listAll('/milestones?state=all');
const existingIssues = dryRun ? [] : (await listAll('/issues?state=all')).filter((i) => !i.pull_request);

for (const ms of backlog.milestones) {
  let milestone = existingMilestones.find((m) => m.title === ms.title);
  if (milestone) {
    log('skip', `milestone ${ms.title}`);
  } else {
    log('create', `milestone ${ms.title}`);
    milestone = dryRun ? { number: 0 } : await gh('/milestones', { method: 'POST', body: { title: ms.title, description: ms.description } });
  }

  for (const issue of ms.issues) {
    if (existingIssues.some((i) => i.title === issue.title)) {
      log('skip', `  issue ${issue.title}`);
      continue;
    }
    log('create', `  issue ${issue.title}`);
    if (!dryRun) {
      await gh('/issues', {
        method: 'POST',
        body: { title: issue.title, body: issue.body, labels: issue.labels, milestone: milestone.number },
      });
    }
  }
}

console.log(`Done for ${repo}.`);
