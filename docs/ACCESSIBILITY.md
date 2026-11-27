# Accessibility

Target: **WCAG 2.1 AA**. Checked on every pull request by `npm run test:a11y` ([e2e/a11y.spec.ts](../e2e/a11y.spec.ts)): axe-core on all 9 pages, English and Turkish, phone and desktop, light and dark mode, with empty data, sample data, the menu open and in support mode. Plus keyboard and reduced-motion tests.

Run it locally:

```bash
npm run build
npx playwright install chromium   # or: CHROME_PATH=/path/to/chrome
npm run test:a11y
```

## Audit 2026-11-27 (issue #14)

| # | Problem (axe rule) | Where | Fix |
| --- | --- | --- | --- |
| 1 | Text contrast below 4.5:1 (`color-contrast`) | Level name under the gauge used the level's fill colour (teal, yellow…) | Every level now has a darker `text` colour (≥ 4.5:1); dark mode keeps the bright one |
| 2 | White text on `sky-600` (4.1:1) and `emerald-600` (3.8:1) | Save, Mark as done, menu, 112 call button | Buttons use `sky-700` (5.9:1) and `emerald-700` (5.5:1) |
| 3 | Faded rows (`opacity-50`) | Ascent plan, finished levels | Grey text instead of opacity |
| 4 | `slate-400` text on white (2.6:1) | Done and cancelled tasks | `slate-500` in light mode, `slate-400` in dark mode |
| 5 | White text on light status colours | Task board chips (done, cancelled, missed) | Darker chip colours (≥ 4.5:1); charts keep the lighter ones |
| 6 | White text on light level colours | Growth strategy week bars | Dark text on a tint over white, in both modes |
| 7 | `slate-500` on `sky-50` | Active item in the mega menu | `slate-600` |
| 8 | Progress bar without a name (`aria-progressbar-name`) | Level-up progress | Labelled by its heading |
| 9 | Focusable content inside `aria-hidden` (`aria-hidden-focus`) | Blurred locked levels in the level map | Locked content is `inert` |
| 10 | Accessible name not matching visible text (`label-content-name-mismatch`) | "Suggested by @user" credit | Name is the visible text plus "(GitHub)" |
| 11 | Scrollable table not reachable by keyboard (`scrollable-region-focusable`) | 4-week trend table | Region is focusable and labelled |
| 12 | Motion ignored "reduce motion" | Transitions and smooth scrolling | CSS media query and `scrollBehavior()` turn them off |

## Rules for new UI

- Text on white needs 4.5:1. Use Tailwind `-700` shades for coloured buttons and text, `slate-500` or darker for grey text.
- Colour never carries meaning alone: statuses have labels, charts have a text summary and a table.
- Every control works with a keyboard; menus close with Escape and return focus.
- Touch targets are at least 44 px tall on phones.
- Don't use `opacity` to fade text; use a grey colour.
