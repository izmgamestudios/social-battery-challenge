# Social Battery Challenge

A daily, level-based social skills practice app. One honest check-in, one small step, every day.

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
npm run build      # typecheck + one self-contained file: dist/index.html
```

`dist/index.html` has all JS and CSS inlined, so it runs from any static host, GitHub Pages or even straight from disk.

## Project structure

```
src/
  domain/       pure logic: levels, tasks, progress, level-up, ladder, growth, board, today's plan, comfort kit, custom tasks, cookie storage
  export/       .sbctdz, JSON, CSV, XLSX, DOCX, PDF, HTML, MD, TXT writers (zip and pdf hand-built)
  components/   React UI
  i18n/         i18next setup, en.ts (source) and tr.ts (type-checked against en)
  config.ts     REPO_URL used by the "suggest a task" link
docs/           roadmap, sprint backlog
scripts/        create-backlog.mjs: creates labels, milestones and issues on GitHub
```

## Contributing

Contributions are welcome: code, translations and especially **task ideas**.

- **Suggest a task:** use the form in the app or [open a task suggestion](https://github.com/izmgamestudios/social-battery-challenge/issues/new?template=task_suggestion.yml).
- **Code:** read [CONTRIBUTING.md](CONTRIBUTING.md). Every change needs tests and both languages.
- **Safety:** every task and every text near the support screen follows [SAFETY.md](SAFETY.md).
- **Roadmap:** see [docs/ROADMAP.md](docs/ROADMAP.md).

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md). Security issues: see [SECURITY.md](SECURITY.md).

## Türkçe

**Sosyal Pil Challenge**, seviye tabanlı günlük bir sosyal beceri antrenmanıdır; terapi değildir. Her gün sosyal pil yüzdeni girersin, seviyene göre bir görev ve bir şarj adımı alırsın. Pil %15'in altındaysa görev yerine destek kaynakları (112, MHRS) ve kanıta dayalı küçük rahatlama adımları gösterilir. Veriler sadece kendi tarayıcında kalır.

Katkı vermek için: uygulamadaki **Görev öner** formunu kullan veya [GitHub'da görev öner](https://github.com/izmgamestudios/social-battery-challenge/issues/new?template=task_suggestion.yml). Kod katkısı için [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 Hüseyin Bayer (izmgamestudios) and contributors.
