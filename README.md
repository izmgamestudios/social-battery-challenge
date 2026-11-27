# Social Battery Challenge

[![Live demo](https://img.shields.io/badge/demo-live-0ea5e9)](https://izmgamestudios.github.io/social-battery-challenge/)
[![CI](https://github.com/izmgamestudios/social-battery-challenge/actions/workflows/ci.yml/badge.svg)](https://github.com/izmgamestudios/social-battery-challenge/actions/workflows/ci.yml)
[![Pages](https://github.com/izmgamestudios/social-battery-challenge/actions/workflows/pages.yml/badge.svg)](https://github.com/izmgamestudios/social-battery-challenge/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-22c55e)](LICENSE)

A daily, level-based social skills practice app. One honest check-in, one small step, every day.

**▶ Live demo: [izmgamestudios.github.io/social-battery-challenge](https://izmgamestudios.github.io/social-battery-challenge/)** · open **Demo → Load sample data** to explore with three weeks of example progress.

<p align="center">
  <img src="docs/media/demo.gif" alt="20-second walkthrough: check in, finish a task, load sample data, open Progress, Plan and the menu" width="300">
</p>

| Today | Progress | Plan | Menu |
| --- | --- | --- | --- |
| <img src="docs/media/mobile-today.png" alt="Today: weekly check and today's tasks" width="180"> | <img src="docs/media/mobile-progress.png" alt="Progress: growth chart against the level plan" width="180"> | <img src="docs/media/mobile-plan.png" alt="Plan: ascent calendar with daily time budget" width="180"> | <img src="docs/media/mobile-menu.png" alt="Mobile menu with all sections" width="180"> |

<img src="docs/media/desktop-menu.png" alt="Desktop header with the mega menu open" width="720">

English first, Turkish as the second language (Türkiye is the pilot region). MIT licensed.

> **This is skills practice, not therapy or medical advice.** If your battery is very low, the app shows support resources instead of tasks. If you are in crisis, call your local emergency number or find a free helpline at [findahelpline.com](https://findahelpline.com). In Türkiye: **112**.

## What it does

| Feature | Details |
| --- | --- |
| Daily check-in | A 0–100 social battery slider mapped to 8 levels, from L0 Power Off to L7 Overload |
| Support first | Below 15% there are no tasks: support resources (TR: 112 + MHRS, EN: local emergency number + Find A Helpline) and a small comfort kit with open-access research behind each step |
| Daily tasks | 100 built-in tasks (EN + TR) plus your own. One level task and one recharge step per day; a finished task doesn't return for 14 days |
| Level-up | 3 level tasks within 7 days unlock a stretch task from the next level; finishing it unlocks that level for good |
| Level map | Every task by level; locked levels are blurred until unlocked |
| Ascent calendar | A dated plan from your current level with a daily time budget: 5 → 15 → 30 → 60 → 180 min |
| Suggest a task | Add your own tasks to your rotation and suggest them to the community through a prefilled GitHub issue |
| Task layers | Every day: a day task and a recharge step. Every week: one bigger *task of the week* (double XP). Every level: one *level task* milestone (100 XP) |
| Task board | Every task you were given, colour-coded as done / to do / cancelled / missed, with filters (status, kind, period), a status donut and a 6-week chart. Cancel a task any time: no XP, no penalty |
| Growth strategy | Per-level targets (days, points, pace, weekly milestones, task-completion target) and a chart of your position in the level against the plan, with a ±15 on-track band |
| Community tasks | Accepted suggestions live in JSON task packs (`tasks/*.json`), checked in CI with the in-app rules. Each shows a "Suggested by @user" credit; one is featured as the **community pick of the week** (never at L0–L1) |
| Weekly check | Five non-clinical questions about the past week suggest a battery value (15–95 %). It never places anyone in the support range and only moves the slider; the person decides. 4-week trend |
| Navigation | Hash routes (`#/today`, `#/progress`, `#/plan`, `#/community`, `#/data`, `#/guide`, `#/faq`, `#/credits`, `#/demo`), a header mega menu on desktop, a bottom tab bar on phones, and a footer with contact details |
| Guide, FAQ, Credits | Step-by-step guide, 10 FAQs and credits for the maker, the studies behind the comfort kit and the open-source stack (EN + TR) |
| Demo | Links to the live GitHub Pages build and loads three weeks of sample data built with the real rules |
| 4-week trend | Battery line and tasks per day for 28 days, with a plain-language summary and a table |
| Accessibility | WCAG 2.1 AA checked with axe in CI on every page (EN/TR, phone/desktop, light/dark), keyboard and reduced-motion tests. See [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md) |
| Progress | XP, streak (one missed day a week is forgiven), badges, 7-day chart, 9:16 share card |
| Import / export | Own backup format **.sbctdz** (deflate-compressed, SHA-256 checksum) and JSON restore everything; CSV, Excel (.xlsx), PDF, Word (.docx), HTML, Markdown and TXT are reports. All built in the browser with no extra libraries |
| Privacy and storage | No backend, no database, no accounts, no tracking. Progress is stored in first-party cookies (compressed, split into ≤2 chunks of 3.8 KB, SameSite=Lax, 400-day lifetime) with a localStorage copy as backup when cookies are blocked or full |

## Quick start

```bash
git clone https://github.com/izmgamestudios/social-battery-challenge.git
cd social-battery-challenge
npm install
npm run dev        # http://localhost:5173
npm test           # unit + component tests (Vitest)
npm run test:a11y  # accessibility checks on the build (Playwright + axe)
npm run build      # typecheck + one self-contained file: dist/index.html
```

`dist/index.html` has all JS and CSS inlined, so it runs from any static host, GitHub Pages or even straight from disk.

## Project structure

```
src/
  domain/       pure logic: levels, tasks, progress, level-up, ladder, growth, board, today's plan, comfort kit, custom tasks, cookie storage
  export/       .sbctdz, JSON, CSV, XLSX, DOCX, PDF, HTML, MD, TXT writers (zip and pdf hand-built)
  components/   React UI (layout/: header mega menu, bottom nav, footer)
  pages/        Guide, FAQ, Credits, Demo
  routes.ts     hash router
  i18n/         i18next setup, en.ts (source) and tr.ts (type-checked against en)
  config.ts     REPO_URL, DEMO_URL and the maker's contact details
tasks/          community task packs (JSON) and their schema
docs/           roadmap, sprint backlog, triage flow
scripts/        create-backlog.mjs: creates labels, milestones and issues on GitHub
```

## Contributing

Contributions are welcome: code, translations and especially **task ideas**.

- **Suggest a task:** use the form in the app or [open a task suggestion](https://github.com/izmgamestudios/social-battery-challenge/issues/new?template=task_suggestion.yml). Accepted tasks go into [`tasks/community.json`](tasks/community.json) and show a "Suggested by @you" credit in the app.
- **Suggestions waiting for review:** [dashboard](https://github.com/izmgamestudios/social-battery-challenge/issues?q=is%3Aissue+is%3Aopen+label%3Aneeds-review+sort%3Acreated-asc) · target: a reply within 7 days.
- **Code:** read [CONTRIBUTING.md](CONTRIBUTING.md). Every change needs tests and both languages.
- **Safety:** every task and every text near the support screen follows [SAFETY.md](SAFETY.md).
- **Roadmap:** see [docs/ROADMAP.md](docs/ROADMAP.md).

Maintainers: suggestions are triaged as described in [docs/TRIAGE.md](docs/TRIAGE.md). Changes are listed in [CHANGELOG.md](CHANGELOG.md).

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md). Security issues: see [SECURITY.md](SECURITY.md).

## Türkçe

**Sosyal Pil Challenge**, seviye tabanlı günlük bir sosyal beceri antrenmanıdır; terapi değildir. Her gün sosyal pil yüzdeni girersin, seviyene göre bir görev ve bir şarj adımı alırsın. Pil %15'in altındaysa görev yerine destek kaynakları (112, MHRS) ve kanıta dayalı küçük rahatlama adımları gösterilir. Veriler sadece kendi tarayıcında kalır.

Katkı vermek için: uygulamadaki **Görev öner** formunu kullan veya [GitHub'da görev öner](https://github.com/izmgamestudios/social-battery-challenge/issues/new?template=task_suggestion.yml). Kod katkısı için [CONTRIBUTING.md](CONTRIBUTING.md).

Canlı demo: [izmgamestudios.github.io/social-battery-challenge](https://izmgamestudios.github.io/social-battery-challenge/). Uygulamada **Demo → Örnek veriyi yükle** ile üç haftalık örnek ilerlemeyle gezebilirsin. **Rehber**, **SSS** ve **Emeği geçenler** sayfaları Türkçe de var.

## Contact

**Hüseyin Bayer** · IZM Game Studios
[LinkedIn](https://www.linkedin.com/in/huseyin-bayer-izmgamestudios) · [izmgamestudios@gmail.com](mailto:izmgamestudios@gmail.com) · [0541 770 92 05](tel:+905417709205)

## License

[MIT](LICENSE) © 2026 Hüseyin Bayer (izmgamestudios) and contributors.
