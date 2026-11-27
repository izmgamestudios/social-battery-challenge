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

## Adding a built-in task (from an accepted suggestion)

1. Add the task to `MAIN_TASKS` in `src/domain/tasks.ts` with a new `id` (`l<level>_<short_name>`), `type` and `levels`.
2. Add the English text to `tasks` in `en.ts` and the Turkish text in `tr.ts`. Max 110 characters each.
3. Update the count in `src/domain/tasks.test.ts`.
4. In the PR description, link the suggestion issue so the suggester is credited.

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
