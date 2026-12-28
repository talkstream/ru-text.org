// Theme: the system setting by default, a stored choice wins from the first paint, the button exists
// only with JavaScript, and the inline boot script is allowed by the page's CSP.
import { test, expect, type Page } from '@playwright/test';
import { colour } from './colours';

const KEY = 'ru-text:theme';
const bg = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
const PAPER = colour('light', 'bg');
const NIGHT = colour('dark', 'bg');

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
  await expect(page.locator('.nav-menu').getByRole('button', { name: 'Тёмная тема', exact: true })).toBeVisible();
  await expect(button.locator('.icon--moon')).toBeVisible();
  await expect(button.locator('.icon--sun')).toBeHidden();
  await button.click();
  await expect.poll(() => bg(page)).toBe(NIGHT);
  await page.reload();
  await expect.poll(() => bg(page)).toBe(NIGHT); // that it is so before the first paint is the case above
  await menu.click();
  await expect(page.locator('.nav-menu').getByRole('button', { name: 'Светлая тема', exact: true })).toBeVisible();
  await expect(button.locator('.icon--sun')).toBeVisible();
  await button.click();
  await expect.poll(() => bg(page)).toBe(PAPER);
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe('light');
});

for (const [path, dark, light] of [['/how/', 'Тёмная тема', 'Светлая тема'], ['/en/how/', 'Dark theme', 'Light theme']] as const) {
  test(`${path}: the footer has the switch of the menu, by the same name, and a press leaves the reader where he was`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(path);
    const button = page.locator('.site-footer [data-theme-button]');
    await expect(page.locator('[data-theme-button]')).toHaveCount(2);
    await button.scrollIntoViewIfNeeded();
    await expect(button).toHaveAccessibleName(dark);
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    const before = (await button.boundingBox())!;
    await button.click();
    await expect.poll(() => bg(page)).toBe(NIGHT);
    await expect(button).toHaveAccessibleName(light);
    const after = (await button.boundingBox())!;
    expect(Math.abs(after.y - before.y)).toBeLessThan(2);
    await page.locator('.nav-menu summary').click();
    await expect(page.locator('.nav-menu').getByRole('button', { name: light, exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await button.click();
    await expect.poll(() => bg(page)).toBe(PAPER);
    expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe('light');
  });
}

/** The colour the bar of the browser takes: of the meta whose condition holds. */
const bar = (page: Page) => page.evaluate(() => {
  const m = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].filter((x) => matchMedia(x.media).matches);
  const probe = document.createElement('i');
  probe.style.color = m[0]?.content ?? '';
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return [m.length, color];
});
const choose = async (page: Page) => {
  await page.locator('.nav-menu summary').click();
  await page.locator('.nav-menu__theme button').click();
  // The closed menu takes its step of the history back: a reload before that would be cut off.
  await expect.poll(() => page.evaluate(() => Boolean(history.state?.menu))).toBe(false);
};

for (const system of ['light', 'dark'] as const) {
  test(`the bar of the browser and what it draws by itself go with the page: the system is ${system}, then the reader chooses the other`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: system });
    await page.goto('/how/');
    expect(await bar(page)).toEqual([1, await bg(page)]);
    const before = await bg(page);
    await choose(page);
    await expect.poll(() => bg(page)).not.toBe(before);
    expect(await bar(page)).toEqual([1, await bg(page)]);
    await page.reload();
    expect(await bar(page)).toEqual([1, await bg(page)]);
    // The canvas before the style sheet has come is drawn by this word alone.
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', system === 'light' ? 'dark' : 'light');
  });
}

test('the words of the red button have the colour the theme gives them, not the one of a name', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    const look = (q: string) => page.locator(q).first().evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e).color]);
    expect(await look('main .btn--primary:visible')).toEqual([colour(scheme, 'action'), colour(scheme, 'on-action')]);
    expect((await look('.site-header .connect'))[1]).toBe(colour(scheme, 'head'));
    expect((await look('main h2'))[1]).toBe(colour(scheme, 'head'));
  }
});

test('«back» and a tab beside show the theme that was chosen last', async ({ page, context }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/how/');
  const beside = await context.newPage();
  await beside.emulateMedia({ colorScheme: 'light' });
  await beside.goto('/rules/');
  await page.goto('/rules/');
  await choose(page);
  await expect.poll(() => bg(page)).toBe(NIGHT);
  await expect.poll(() => bg(beside)).toBe(NIGHT);
  await page.goBack();
  await expect.poll(() => bg(page)).toBe(NIGHT);
  // Whether a browser under a test keeps the page for «back» is its own affair: the event it would send is sent here.
  await page.evaluate((key) => {
    localStorage.setItem(key, 'light');
    dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  }, KEY);
  await expect.poll(() => bg(page)).toBe(PAPER);
});

test('closed storage: a press still turns the page, and nothing breaks', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('closed', 'SecurityError'); } }); });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/how/');
  await choose(page);
  await expect.poll(() => bg(page)).toBe(NIGHT);
  expect(errors).toEqual([]);
});

test('a dark page is printed as a light one, with the light mark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/law/');
  await choose(page);
  await expect.poll(() => bg(page)).toBe(NIGHT);
  await page.emulateMedia({ media: 'print' });
  expect(await bg(page)).toBe(PAPER);
  expect(await page.locator('main p').first().evaluate((p) => getComputedStyle(p).color)).toBe(colour('light', 'fg'));
  await expect(page.locator('.site-header .lockup .when-light')).toBeVisible();
  await expect(page.locator('.site-header .lockup .when-dark')).toBeHidden();
});

test('a contrast theme of the system over the chosen light: the drawings and the marks take its colours and stay seen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', forcedColors: 'active' });
  await page.goto('/law/');
  const seen = await page.evaluate(() => {
    const probe = (value: string) => { const i = document.createElement('i'); i.style.cssText = `forced-color-adjust: none; color: ${value}`; document.body.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
    const fill = (q: string) => getComputedStyle(document.querySelector(q)!).fill;
    return { text: probe('CanvasText'), ground: probe('Canvas'), mass: fill('.pic .p-mass'), on: fill('.pic text.p-on'), figure: fill('.pic path:not([class])') };
  });
  expect([seen.mass, seen.on, seen.figure]).toEqual([seen.text, seen.ground, seen.text]);
  expect(seen.text).not.toBe(seen.ground);
});

for (const [system, chosen] of [['dark', 'light'], ['light', 'dark']] as const) {
  test(`a ${system} contrast theme of the system over the chosen ${chosen}: the mark is the one for the ground of the system`, async ({ page }) => {
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [KEY, chosen]);
    await page.emulateMedia({ colorScheme: system, forcedColors: 'active' });
    await page.goto('/how/');
    await expect(page.locator(`.site-header .lockup .when-${system}`)).toBeVisible();
    await expect(page.locator(`.site-header .lockup .when-${chosen}`)).toBeHidden();
  });
}

for (const scheme of ['light', 'dark'] as const) {
  test(`«more contrast» of the system, ${scheme}: every role has a colour, the frame and the focus are seen`, async ({ page, browserName }) => {
    await page.emulateMedia({ colorScheme: scheme, contrast: 'more' });
    await page.goto('/');
    const got = await page.evaluate(() => {
      const s = getComputedStyle(document.documentElement);
      const roles = ['fg', 'head', 'fg-soft', 'fg-faint', 'edge', 'rule', 'mass', 'on-mass', 'figure', 'dash', 'pale', 'gone', 'plate', 'on-plate', 'press', 'spot', 'hover', 'lift', 'over', 'foot', 'leaf', 'action', 'on-action', 'accent-word'];
      return { empty: roles.filter((n) => !s.getPropertyValue(`--${n}`).trim()), frame: getComputedStyle(document.querySelector('.site-header .connect')!).borderTopStyle };
    });
    for (let i = 0; i < 2; i += 1) await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    const focus = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
    expect({ ...got, focus }).toEqual({ empty: [], frame: 'solid', focus: 'solid' });
  });
}

test('the switch names the other theme when the system chose the one on screen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/how/');
  await page.locator('.nav-menu summary').click();
  await expect(page.locator('.nav-menu').getByRole('button', { name: 'Светлая тема', exact: true })).toBeVisible();
  await page.locator('.nav-menu').getByRole('button', { name: 'Светлая тема', exact: true }).click();
  await expect.poll(() => bg(page)).toBe(PAPER);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('no button that cannot work, and the system setting still rules', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await page.locator('.nav-menu summary').click();
    await expect(page.locator('.nav-menu__list a').first()).toBeAttached();
    for (const b of await page.locator('[data-theme-button]').all()) await expect(b).toBeHidden();
    expect(await bg(page)).toBe(NIGHT);
  });
});
