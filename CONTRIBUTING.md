# Contributing

Thanks for helping. This project helps people with low social energy take small, safe steps, so **safety and clarity come before features**. Please read [SAFETY.md](SAFETY.md) before you add or change any user-facing text.

## Ways to help

| Type | How |
| --- | --- |
| Task idea | In-app **Suggest a task** form, or the [task suggestion form](https://github.com/izmgamestudios/social-battery-challenge/issues/new?template=task_suggestion.yml) |
| Bug | [Bug report form](https://github.com/izmgamestudios/social-battery-challenge/issues/new?template=bug_report.yml) |
| Idea | [Feature request form](https://github.com/izmgamestudios/social-battery-challenge/issues/new?template=feature_request.yml) |
| Code / translation | Pick an issue labelled `good first issue` or one from the current sprint milestone, then open a pull request |

## Development

```bash
npm install
npm run dev
npm test          # must pass
npm run build     # must pass (typecheck + build)
npm run lint
```

Requirements: Node 20+.

## Pull request rules

1. Branch from `main`: `feat/short-name`, `fix/short-name`, `docs/short-name`.
2. Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/): `feat: add weekly self-test`.
3. **Tests:** new logic in `src/domain/` gets unit tests; new UI behaviour gets a test in `src/App.test.tsx` or a component test.
4. **Both languages:** every new key goes into `src/i18n/locales/en.ts` and `tr.ts`. `tr.ts` is typed against `en.ts`, so a missing key fails the build.
5. **Accessibility:** labels on every control, visible focus, 44px touch targets, works at 360px width.
6. **Privacy:** no analytics, trackers, external fonts or network calls without an issue and maintainer approval first.
7. Keep PRs small. One concern per PR.

## Adding a community task (from an accepted suggestion)

Accepted suggestions go into a **task pack**, a JSON file in [`tasks/`](tasks/). No TypeScript needed.

1. Open `tasks/community.json` (or add a new `tasks/<theme>.json`; every file in the folder is loaded).
2. Add an entry:

   ```json
   {
     "id": "cm_short_name",
     "level": 3,
     "type": "voice",
     "suggestedBy": "github-username",
     "issue": 42,
     "text": {
       "en": "Ask someone to recommend a book, film or song, then try it.",
       "tr": "Birinden kitap, film ya da şarkı önerisi iste ve dene."
     }
   }
   ```

   | Field | Rule |
   | --- | --- |
   | `id` | `cm_` + lowercase letters, digits or `_`; unique across all packs |
   | `level` | 2–7 (L0–L1 never get tasks) |
   | `type` | `contact`, `voice`, `camera`, `broadcast`, `stage` or `recharge` |
   | `suggestedBy` | GitHub username without `@`; shown in the app as "Suggested by @…" |
   | `issue` | Optional: the suggestion's issue number |
   | `text.en`, `text.tr` | 10–110 characters, no links, nothing on the blocklist (same rules as the in-app form) |

3. Optional: feature it as the **community pick of the week** by adding `"YYYY-MM-DD": "cm_short_name"` under `featured`. The date must be a Monday. The pick is shown to people at that level or one level below, and it is the task for that week's Sunday video.
4. Run `npm run check:tasks`. CI runs the same check and fails on any problem, naming the file and the task.

Editors that understand JSON Schema autocomplete and check the file through `"$schema": "./schema.json"`.

### Built-in tasks

The 100 core tasks stay in `MAIN_TASKS` in `src/domain/tasks.ts`, with texts in `en.ts` and `tr.ts`. Change them only in a PR that updates the count in `src/domain/tasks.test.ts`.

### Review checklist for task suggestions (maintainers)

- [ ] Doable by most people in one day, in under the level's daily time budget
- [ ] Safe: no dares, no risk to the person or others, nothing involving self-harm, food restriction, alcohol, drugs or money
- [ ] Respectful of other people's consent (no filming strangers, no pranks)
- [ ] Fits the level and type; not a duplicate of an existing task
- [ ] Clear in both languages; no brand names or links
- [ ] Label `accepted` and add to the current sprint, or close with a kind reason

## Adding a language

1. Copy `src/i18n/locales/en.ts` to `<code>.ts` and type it as `Translation`.
2. Register it in `src/i18n/index.ts` (`resources`, `SUPPORTED_LANGUAGES`).
3. Add verified crisis resources for that language/region in `src/domain/crisisResources.ts`, with a source link in the PR. See [SAFETY.md](SAFETY.md).

## Adding a comfort step (L0–L1)

Comfort steps need a peer-reviewed, open-access source that measured stress or mood. Add it to `src/domain/comfort.ts` with the source URL, both translations, and a test. No cold-water, pain or other shock-based techniques.
