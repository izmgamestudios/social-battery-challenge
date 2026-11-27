# Roadmap

Six one-week sprints from open-source launch to v1.0. Each sprint is a GitHub milestone; each item is an issue. `npm run backlog` creates them (see below).

| Sprint | Goal | Issues |
| --- | --- | --- |
| Sprint 1 · Open-source launch (Week 1) | Public repo with green CI, a live demo on GitHub Pages and a v0.1.0 release. | 5 |
| Sprint 2 · Community task pipeline (Week 2) | Turn accepted community suggestions into built-in tasks within a week, with credit. | 5 |
| Sprint 3 · Weekly self-test and insights (Week 3) | A 5-question weekly self-check and a simple trend view, all on-device. | 4 |
| Sprint 4 · Installable app and reminders (Week 4) | Install to the home screen, work offline, optional gentle daily reminder. | 4 |
| Sprint 5 · Content and community loop (Week 5) | Connect the daily videos and the app; measure without tracking people. | 4 |
| Sprint 6 · Pilot review and v1.0 (Week 6) | Review the Türkiye pilot, fix what it shows and ship v1.0 in English. | 4 |

## Sprint 1 · Open-source launch

**Week 1.** Public repo with green CI, a live demo on GitHub Pages and a v0.1.0 release.

- [ ] **Push repository and enable branch protection on main** · `infra`  
  Push the initial commit, require CI to pass and one review before merge.
- [ ] **Enable GitHub Pages and publish the demo** · `infra`  
  Turn on Pages (source: GitHub Actions) so `pages.yml` deploys `dist/` on every push to main.
- [ ] **Release v0.1.0 with changelog** · `infra`  
  Tag the first release and write a short changelog (features, safety model, known limits).
- [ ] **Add screenshots and a 20-second demo GIF to README** · `community`, `good first issue`  
  People decide in seconds; show the check-in, a task and the level map.
- [ ] **Create labels and triage flow for task suggestions** · `community`, `safety`  
  `needs-review` → `accepted` or closed with a kind reason, following the CONTRIBUTING checklist.

## Sprint 2 · Community task pipeline

**Week 2.** Turn accepted community suggestions into built-in tasks within a week, with credit.

- [ ] **Credit community authors in the app** · `community`, `enhancement`  
  Accepted tasks keep a `suggestedBy` GitHub handle and show a small credit line on the task card.
- [ ] **Task of the week** · `community`, `content`  
  Highlight one accepted community task each week on the home screen and in the Sunday video.
- [ ] **Import tasks from a JSON file** · `enhancement`  
  Let contributors add task packs (`tasks/*.json`) instead of editing TypeScript, validated at build time.
- [ ] **Moderation SLA and suggestion dashboard** · `community`  
  Weekly review of open suggestions; target: reply within 7 days.
- [ ] **Expand the in-app blocklist with reviewer feedback** · `safety`  
  Keep the device-side filter in sync with what reviewers decline most often.

## Sprint 3 · Weekly self-test and insights

**Week 3.** A 5-question weekly self-check and a simple trend view, all on-device.

- [ ] **Weekly 5-question self-test** · `enhancement`, `safety`  
  Short, non-clinical questions on social energy; suggests a battery value. Never scores L0–L1 as failure.
- [ ] **4-week trend chart** · `enhancement`, `a11y`  
  Show battery, XP and completed tasks for the last 28 days.
- [x] **Export and import my data** (shipped early: .sbctdz + 8 formats) · `enhancement`  
  Let people own their data: download a JSON backup and restore it on another device.
- [ ] **Accessibility audit (WCAG 2.1 AA)** · `a11y`  
  Keyboard, screen reader, contrast, reduced motion.

## Sprint 4 · Installable app and reminders

**Week 4.** Install to the home screen, work offline, optional gentle daily reminder.

- [ ] **PWA manifest and offline support** · `enhancement`, `infra`  
  Add a manifest and service worker for the self-hosted build (Pages / CloudPanel).
- [ ] **Opt-in daily reminder** · `enhancement`, `safety`  
  Local notification at a time the user chooses; off by default; never sent when last check-in was L0–L1.
- [ ] **Türkiye pilot deployment** · `infra`  
  Deploy to a pilot subdomain on the CloudPanel server with HTTPS and security headers.
- [ ] **Deep links from videos** · `content`, `i18n`  
  `?lng=tr&level=3` opens the app in the right language and shows the matching level.

## Sprint 5 · Content and community loop

**Week 5.** Connect the daily videos and the app; measure without tracking people.

- [ ] **Per-task share card** · `content`, `enhancement`  
  Share card shows the completed task (not the battery value) as an option.
- [ ] **Privacy-friendly aggregate metrics** · `infra`, `safety`  
  Optional, self-hosted, cookie-free counts (e.g. check-ins per day by level band, never per person; L0–L1 only as a support-screen counter).
- [ ] **Video script library in the repo** · `content`, `i18n`  
  Markdown scripts for the 30-day calendar (hook, task, CTA) in EN and TR.
- [ ] **Battery partner pairing (manual MVP)** · `community`, `safety`  
  Document a simple, consent-based pairing flow through a form before building anything.

## Sprint 6 · Pilot review and v1.0

**Week 6.** Review the Türkiye pilot, fix what it shows and ship v1.0 in English.

- [ ] **Pilot KPI review** · `community`  
  Compare pilot numbers with the targets in the strategy doc; decide go/no-go for the global EN launch.
- [ ] **Professional review of L0–L2 content** · `safety`  
  A licensed psychologist reviews support-screen, comfort kit and L2 texts.
- [ ] **Third language: call for translators** · `i18n`, `good first issue`  
  Open a translation guide and issue for the next language.
- [ ] **Release v1.0.0** · `infra`, `community`  
  Stable release with changelog, demo and contributor credits.

## Creating the milestones and issues on GitHub

```bash
GITHUB_TOKEN=<token with repo scope> npm run backlog
# or: GITHUB_REPOSITORY=owner/repo GITHUB_TOKEN=... node scripts/create-backlog.mjs --dry-run
```

The script is idempotent: it skips labels, milestones and issues that already exist (matched by name or title).
