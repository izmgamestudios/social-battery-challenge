// e2e/a11y.spec.ts
// WCAG 2.1 AA checks with axe-core on every page, in English and Turkish, on phone
// and desktop, with empty data, sample data and in support mode.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const ROUTES = ['today', 'progress', 'plan', 'community', 'data', 'guide', 'faq', 'credits', 'demo'] as const;
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

const audit = async (page: Page, label: string) => {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const report = violations.map((v) => `${label} · ${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.map((n) => n.target.join(' ')).join('\n  ')}`);
  if (process.env.A11Y_REPORT) {
    for (const r of report) console.log(`A11Y ${r}`);
    return;
  }
  expect(report, report.join('\n')).toEqual([]);
};

const go = async (page: Page, route: string, lng: string) => {
  await page.goto(`./?lng=${lng}#/${route}`);
  await page.waitForSelector(`[data-testid=view-${route}]`);
};

const loadSample = async (page: Page, lng: string) => {
  await go(page, 'demo', lng);
  await page.getByTestId('demo-load').click();
  await page.getByTestId('demo-loaded').waitFor();
};

for (const lng of ['en', 'tr']) {
  test(`every page with sample data passes axe (${lng})`, async ({ page }) => {
    await loadSample(page, lng);
    for (const route of ROUTES) {
      await go(page, route, lng);
      // Open collapsed content so it is checked too.
      for (const d of await page.locator('details').all()) await d.evaluate((el) => el.setAttribute('open', ''));
      await audit(page, `${lng} #/${route}`);
    }
  });

  test(`first visit, menu and support mode pass axe (${lng})`, async ({ page }) => {
    await go(page, 'today', lng);
    await audit(page, `${lng} first visit`);
    await page.getByTestId('menu-toggle').click();
    await audit(page, `${lng} menu open`);
    await page.keyboard.press('Escape');
    await page.getByTestId('battery-slider').fill('8');
    await page.getByTestId('save-checkin').click();
    await page.getByTestId('safety-screen').waitFor();
    await audit(page, `${lng} support mode`);
  });
}

test('dark mode passes axe on every page', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await loadSample(page, 'en');
  for (const route of ROUTES) {
    await go(page, route, 'en');
    await audit(page, `dark #/${route}`);
  }
});

test('keyboard: skip link, menu and focus return', async ({ page }) => {
  await go(page, 'today', 'en');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();

  await page.getByTestId('menu-toggle').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('mega-menu')).toBeVisible();
  await expect(page.getByTestId('menu-today')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('mega-menu')).toBeHidden();
  await expect(page.getByTestId('menu-toggle')).toBeFocused();
});

test('keyboard: the weekly check can be answered without a mouse', async ({ page }) => {
  await go(page, 'today', 'en');
  const first = page.getByTestId('selftest-q-energy').locator('input').first();
  await first.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('selftest-q-energy').locator('input:checked')).toHaveValue('1');
});

test('respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await go(page, 'today', 'en');
  const duration = await page.getByTestId('save-checkin').evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(duration).toMatch(/^0s|^1e-05s|^0\.00001s/);
});
