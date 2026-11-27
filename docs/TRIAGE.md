# Triage flow

How maintainers handle issues, especially **task suggestions**. Target: a first reply within 3 days, a decision within **7 days**.

- **Dashboard:** [open suggestions waiting for review, oldest first](https://github.com/izmgamestudios/social-battery-challenge/issues?q=is%3Aissue+is%3Aopen+label%3Aneeds-review+sort%3Acreated-asc)
- **Reminder:** every Monday the *Weekly triage reminder* workflow opens (or updates) one issue listing what is waiting and what is over the 7-day target. It closes itself when nothing is waiting. Run it by hand from Actions → Weekly triage reminder → Run workflow.

## Labels

| Label | Meaning |
| --- | --- |
| `task-suggestion` | Added automatically by the task suggestion form |
| `needs-review` | Not looked at yet (added automatically) |
| `accepted` | Will become a built-in task; ready for a PR |
| `safety` | Touches the support screen, crisis content or [SAFETY.md](../SAFETY.md) rules |
| `content` | Task text, comfort kit, guide or FAQ wording |
| `i18n` | Translations |
| `a11y` | Accessibility |
| `community` | Contributors, events, the suggestion pipeline |
| `infra` | CI, Pages, releases |
| `good first issue` | Small and well described; good for new contributors |

## Task suggestions

```
new issue (task-suggestion, needs-review)
        │
        ├─ crisis or self-harm content? ──► reply with the crisis reply below, add `safety`, tell a maintainer
        │
        ├─ fails the checklist? ──────────► kind decline reply, close as "not planned"
        │
        └─ passes ────────────────────────► remove `needs-review`, add `accepted`
                                             → PR: add the task to tasks/community.json (see CONTRIBUTING.md)
```

**Checklist** (all must be yes, see [SAFETY.md](../SAFETY.md)):

1. Small, legal, safe and doable in one day.
2. Fits the level it was suggested for (or a better level is obvious).
3. No dares, pranks, money, personal data, alcohol, drugs, gambling, food restriction or self-harm.
4. Doesn't film, post or contact anyone without their consent.
5. Not a duplicate of an existing task (search `src/i18n/locales/en.ts`).
6. Works in both English and Turkish.

## Saved replies

**Accepted**

> Thank you! This is a great fit for L{level}. We'll add it in the next release with a "Suggested by @you" credit in the app and the changelog.

**Declined**

> Thank you for the idea. We can't add this one as a built-in task because {reason}. You can still keep it as your own task in the app (Community → Suggest a task). Ideas that are smaller or work for everyone are very welcome.

**Crisis** (from SAFETY.md, reply first, then notify a maintainer)

> Thank you for telling us. If you don't feel safe right now, please call your local emergency number (in Türkiye, 112) or find a free helpline at findahelpline.com. You matter more than any challenge.

## Bugs and features

- Bugs: reproduce on the [live demo](https://izmgamestudios.github.io/social-battery-challenge/), add `bug`, assign a sprint milestone.
- Features: check against the MVP scope in [ROADMAP.md](ROADMAP.md); if it doesn't fit a sprint, label `enhancement` and leave unassigned.
