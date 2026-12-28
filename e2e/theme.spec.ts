// Theme: the system setting by default, a stored choice wins from the first paint, the button exists
// only with JavaScript, and the inline boot script is allowed by the page's CSP.
import { test, expect, type Page } from '@playwright/test';

const KEY = 'ru-text:theme';
const bg = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
const PAPER = 'rgb(251, 251, 248)';
const NIGHT = 'rgb(24, 24, 27)';

function cspErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error' && /Content Security Policy|Refused to/i.test(m.text())) errors.push(m.text());
  });
  return errors;
}

// The boot script precedes the CSP <meta> (Astro writes it after the layout's head), so no policy
// applies to it: this checks that nothing else on the page is refused. The hash is guarded by check-html.
test('system light: paper ground, no stored choice, no CSP refusal on the page', async ({ page }) => {
  const errors = cspErrors(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  expect(await bg(page)).toBe(PAPER);
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /./);
  expect(errors).toEqual([]);
});

test('system dark: night ground without any click', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  expect(await bg(page)).toBe(NIGHT);
});

test('a stored choice is applied before the first paint (no flash of the other theme)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript((key) => {
    localStorage.setItem(key, 'dark');
    // Record the theme at the first moment the body exists, before any module script ran.
    new MutationObserver((_, obs) => {
      if (document.body) {
        (window as unknown as { firstTheme: string | undefined }).firstTheme = document.documentElement.dataset.theme;
        obs.disconnect();
      }
    }).observe(document, { childList: true, subtree: true });
  }, KEY);
  await page.goto('/');
  expect(await page.evaluate(() => (window as unknown as { firstTheme?: string }).firstTheme)).toBe('dark');
  expect(await bg(page)).toBe(NIGHT);
});

test('the line of the menu switches the theme and keeps the choice; it names what a press gives, with its picture', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  // A choice closes the menu. The name changes with the theme, whoever chose it, so the line needs no tick and no pressed state.
  const button = page.locator('.nav-menu__theme button');
  const menu = page.locator('.nav-menu summary');
  await menu.click();
  await expect(page.getByRole('button', { name: 'Тёмная тема', exact: true })).toBeVisible();
  await expect(button.locator('.icon--moon')).toBeVisible();
  await expect(button.locator('.icon--sun')).toBeHidden();
  await button.click();
  await expect.poll(() => bg(page)).toBe(NIGHT);
  await page.reload();
  await expect.poll(() => bg(page)).toBe(NIGHT); // that it is so before the first paint is the case above
  await menu.click();
  await expect(page.getByRole('button', { name: 'Светлая тема', exact: true })).toBeVisible();
  await expect(button.locator('.icon--sun')).toBeVisible();
  await button.click();
  await expect.poll(() => bg(page)).toBe(PAPER);
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe('light');
});

test('the switch names the other theme when the system chose the one on screen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/how/');
  await page.locator('.nav-menu summary').click();
  await expect(page.getByRole('button', { name: 'Светлая тема', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Светлая тема', exact: true }).click();
  await expect.poll(() => bg(page)).toBe(PAPER);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('no button that cannot work, and the system setting still rules', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await page.locator('.nav-menu summary').click();
    await expect(page.locator('.nav-menu__list a').first()).toBeAttached();
    await expect(page.locator('.nav-menu__theme')).toBeHidden();
    expect(await bg(page)).toBe(NIGHT);
  });
});
