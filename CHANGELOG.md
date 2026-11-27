# Changelog

All notable changes. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [SemVer](https://semver.org/).

## [0.1.0] - 2026-11-27

First public release. Live demo: https://izmgamestudios.github.io/social-battery-challenge/

### Added

- Daily social battery check-in (0–100 %) mapped to 8 levels, L0 Power Off to L7 Overload.
- Support first: below 15 % no tasks; crisis resources (TR: 112 and MHRS, EN: local emergency number and Find A Helpline) and a comfort kit backed by 8 open-access studies.
- 100 built-in tasks (EN + TR) plus 6 level tasks; daily, recharge, weekly (double XP) and level task layers; cancel without penalty.
- Level-up rule: 3 level tasks within 7 days unlock a stretch task; finishing it unlocks the next level for good.
- Level map with blurred locked levels, ascent calendar with daily time budget (5 → 180 min), growth strategy chart per level.
- Task board with done / to do / cancelled / missed colours, filters and charts.
- Weekly 5-question check that suggests a battery value (15–95 %), with a 4-week trend.
- Suggest a task: keep your own tasks and send them to GitHub through a prefilled issue.
- Storage in compressed first-party cookies with a localStorage copy; no backend, no accounts, no tracking.
- Import/export: `.sbctdz` (own format with checksum) and JSON backups; CSV, XLSX, DOCX, PDF, HTML, Markdown and TXT reports.
- App shell: hash routes, header mega menu, mobile bottom tab bar, footer with contact details.
- Guide, FAQ and Credits pages; Demo page with sample data.
- English and Turkish (i18next), MIT license, CI, GitHub Pages deploy, issue forms, sprint backlog script.

[0.1.0]: https://github.com/izmgamestudios/social-battery-challenge/releases/tag/v0.1.0
