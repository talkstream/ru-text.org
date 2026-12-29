// The header and the footer. The mark, two pages, the menu, the button; under 1024 px the
// two pages go into the menu. What is seen stands at one distance; every line of the menu answers alike; «back» closes it. Chromium and WebKit.
import { test, expect, type Page } from '@playwright/test';
import { FOOTER, LEGAL, MENU as MENU_PAGES, NAV, PAGES, inFooter, title } from '../src/lib/pages';

const REPO = 'https://github.com/talkstream/ru-text';
const box = async (page: Page, sel: string) => (await page.locator(sel).boundingBox()) ?? { x: NaN, y: NaN, width: NaN, height: NaN };
const flat = (s: string) => s.replace(/\s+/g, ' ').trim();
const ROW = NAV.map((s) => flat(title(s, 'ru')));
const LINES = MENU_PAGES.map((s) => flat(title(s, 'ru')));
const ACTS = ['GitHub', 'English', 'Тёмная тема'];
const seen = (page: Page, sel: string) => page.locator(sel).evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => (e as HTMLElement).innerText.replace(/\s+/g, ' ').trim()));
/** A press of a person: Playwright's own click first scrolls the page, because the header lies in the padding of the scroll. */
const open = async (page: Page) => { const b = await box(page, '.nav-menu summary'); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const stepped = (page: Page) => expect.poll(() => page.evaluate(() => !!history.state?.menu)).toBe(true);
/** The menu has taken its step of the history back; a person cannot start another page sooner, a script can. */
const settled = (page: Page) => expect.poll(() => page.evaluate(() => history.state)).toBeNull();

test('the names say what is inside: the shortened ones are gone', () => {
  expect(ROW).toEqual(['Как это работает', 'Правила русского текста']);
  expect(LINES).toEqual(['Проверьте абзац', 'Подключить сервер ru-text', 'Какие ИИ работают в России', 'Закон о русском языке', 'Для компаний', 'О проекте', 'Дорожная карта']);
});

for (const faces of ['web font', 'fallback face'] as const) {
  for (const width of [320, 340, 341, 360, 374, 375, 390, 600, 601, 767, 768, 1023, 1024, 1119, 1120, 1440]) {
    test(`header at ${width}, ${faces}: one row, the mark whole, no wrapped word, no horizontal scroll`, async ({ page }) => {
      if (faces === 'fallback face') await page.route(/\.woff2?(\?.*)?$/, (route) => route.abort());
      await page.setViewportSize({ width, height: 800 });
      await page.emulateMedia({ colorScheme: 'light' });
      await page.goto('/b2b/');
      if (faces === 'web font') await page.evaluate(() => document.fonts.ready);
      expect(Math.round((await box(page, '.site-header img.when-light')).width)).toBe(width <= 340 ? 116 : 132);
      const m = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
      expect(m.s).toBe(m.c);
      const row = await page.evaluate((slack) => {
        const items = [...document.querySelectorAll<HTMLElement>('.site-header .lockup, .site-header__nav a, .nav-menu summary, .connect')].filter((e) => e.getClientRects().length);
        const bar = document.querySelector('.site-header__row')!.getBoundingClientRect();
        const wrapped = items.filter((e) => {
          const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const range = document.createRange();
            range.selectNodeContents(n);
            if ((n.textContent ?? '').trim() && !n.parentElement!.closest('.vh') && range.getClientRects().length > 1) return true;
          }
          return false;
        }).map((e) => e.textContent);
        // The items stand one after another: none covers its neighbour, none leaves the row.
        const rects = items.map((e) => e.getBoundingClientRect());
        const over = rects.slice(1).filter((r, i) => r.left < rects[i].right - 0.5).length;
        return { wrapped, over, out: rects.filter((r) => r.top < bar.top || r.bottom > bar.bottom || r.right > bar.right + slack || r.left < bar.left - 0.5).length };
        // Until the web font is in, the letters of WebKit's fallback face are wider: they may take 4 px of the margin of 24.
      }, faces === 'web font' ? 0.5 : 4);
      expect(row).toEqual({ wrapped: [], over: 0, out: 0 });
    });
  }
}

test('the row holds the mark, two pages, the menu and the button; the rest is in the menu, in its order', async ({ page }) => {
  for (const width of [320, 390, 768, 1023, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/b2b/');
    const wide = width >= 1024;
    expect(await seen(page, '.site-header__nav a, .site-header__row > .btn'), String(width)).toEqual(wide ? [...ROW, 'Подключить ru-text'] : ['Подключить']);
    await open(page);
    expect(await seen(page, '.nav-menu__list a, .nav-menu__list button'), String(width)).toEqual([...(wide ? [] : ROW), ...LINES, ...ACTS]);
    for (const l of await page.locator('.nav-menu__list li:visible > *').all()) expect((await l.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    // The things that have a picture everybody knows have it, and only they; the group stands apart by air, not by a line.
    expect(await page.locator('.nav-menu__list li:visible > *').evaluateAll((ls) => ls.map((l) => [...l.querySelectorAll('svg')].filter((s) => s.getClientRects().length).length))).toEqual([...(wide ? [] : ROW), ...LINES].map(() => 0).concat([1, 1, 1]));
    expect(await page.locator('.nav-menu__list ul').nth(1).evaluate((e) => { const s = getComputedStyle(e); return [s.borderTopWidth, s.marginTop]; })).toEqual(['0px', '24px']);
  }
});

// Measured on the raster, from ink to ink: a box of an icon is wider than what is drawn in it, and that is how the gaps came to differ.
for (const [width, gap] of [[1440, 32], [1024, 32], [768, 32], [390, 24], [320, 16]] as const) {
  test(`what is seen in the row stands at one distance, ${gap} px, at ${width}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, colorScheme: 'light' });
    const page = await context.newPage();
    await page.goto('/privacy/');
    await page.evaluate(() => document.fonts.ready);
    const bar = await box(page, '.site-header');
    const shot = await page.screenshot({ clip: { x: 0, y: 0, width, height: bar.height - 2 } });
    const helper = await context.newPage();
    const runs = await helper.evaluate(async (png) => {
      const image = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: 'image/png' }));
      const canvas = document.createElement('canvas');
      [canvas.width, canvas.height] = [image.width, image.height];
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(image, 0, 0);
      const { data } = ctx.getImageData(0, 0, image.width, image.height);
      const out: number[][] = [];
      for (let x = 0; x < image.width; x++) {
        let ink = false;
        for (let y = 0; y < image.height && !ink; y++) { const i = 4 * (y * image.width + x); ink = Math.abs(data[i] - data[0]) + Math.abs(data[i + 1] - data[1]) + Math.abs(data[i + 2] - data[2]) > 60; }
        const last = out.at(-1);
        // Up to 9 px is a space inside one label; the frame of the button and its words are one thing too.
        if (ink && last && x - last[1] <= 9 * 2) last[1] = x; else if (ink) out.push([x, x]);
      }
      return out.map(([a, b]) => [a / 2, (b + 1) / 2]);
    }, shot.toString('base64'));
    const button = (await box(page, '.connect')).x;
    const things = runs.filter(([left]) => left < button - 1);
    const gaps = things.slice(1).map(([left], i) => left - things[i][1]).concat(button - things.at(-1)![1]);
    // On a narrow screen the mark stands at the other edge: the room between it and the icon is what is left.
    const row = gaps.slice(1);
    expect(things.length, JSON.stringify(runs)).toBe(width >= 1024 ? 4 : 2);
    for (const g of row) expect(Math.abs(g - gap), JSON.stringify(gaps)).toBeLessThanOrEqual(2);
    expect(gaps[0]).toBeGreaterThanOrEqual(gap);
    await context.close();
  });
}

test('GitHub leads to the repository and says so to a screen reader; the language leads to the same page in English', async ({ page }) => {
  await page.goto('/how/');
  await open(page);
  await expect(page.getByRole('link', { name: 'ru-text на GitHub' })).toHaveAttribute('href', REPO);
  const link = page.locator('.nav-menu__list a[hreflang]');
  await expect(link).toHaveText('English');
  await expect(link).toHaveAttribute('href', '/en/how/');
  await expect(link).toHaveAttribute('hreflang', 'en');
  await page.goto('/en/how/');
  await expect(page.locator('.nav-menu__list a[hreflang]')).toHaveAttribute('href', '/how/');
  await expect(page.locator('.nav-menu__list a[href="/en/b2b/"]')).toHaveText(title('b2b', 'en'));
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`the open menu at ${width}: named for a screen reader, hung from the header, its right edge the one of the button, paper in an ink frame`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/how/');
    const menu = page.locator('.nav-menu summary');
    await expect(menu).toHaveText('Меню');
    const icon = await menu.boundingBox();
    expect(icon!.width).toBeGreaterThanOrEqual(36);
    expect(icon!.height).toBeGreaterThanOrEqual(48);
    await expect(menu.locator('.icon--menu')).toBeVisible();
    await menu.click();
    await expect(menu.locator('.icon--close')).toBeVisible();
    await expect(menu.locator('.icon--menu')).toBeHidden();
    const [bar, list, button, row] = [await box(page, '.site-header'), await box(page, '.nav-menu__list'), await box(page, '.connect'), await box(page, '.site-header__row')];
    expect(Math.abs(list.y - (bar.y + bar.height))).toBeLessThanOrEqual(1.5);
    // Four columns of twelve from 1120, four of eight from 768, its right edge the one of the button; under it a sheet as wide as the window.
    const want = width >= 1120 ? (row.width - 48) / 3 : width >= 768 ? (row.width - 24) / 2 : width;
    expect(Math.abs(list.width - want)).toBeLessThanOrEqual(1);
    expect(Math.abs(list.x + list.width - (width >= 768 ? button.x + button.width : width))).toBeLessThanOrEqual(1);
    // On the sheet the words stand on the edge of the page, under the mark.
    const words = await page.locator('.nav-menu__list li:visible > *').first().evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().x; });
    expect(Math.abs(words - (width >= 768 ? list.x + 25 : (await box(page, '.site-header .lockup')).x))).toBeLessThanOrEqual(1);
    expect(await page.locator('.nav-menu__list').evaluate((e) => { const s = getComputedStyle(e); const b = getComputedStyle(document.body); return [s.boxShadow, s.borderRadius, s.borderTopWidth, s.borderTopColor === b.color, s.backgroundColor === getComputedStyle(document.documentElement).backgroundColor]; })).toEqual(['none', '0px', '1px', true, true]);
  });
}

test('every line of the menu answers alike to the pointer, to a press and to the keyboard: the switch of the theme too', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto('/privacy/');
  await open(page);
  // A press is looked at, not obeyed: nothing is chosen and the menu stays.
  await page.evaluate(() => document.addEventListener('click', (e) => { if ((e.target as Element).closest('.nav-menu__list')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true));
  const lines = page.locator('.nav-menu__list li:visible > *');
  const look = (i: number) => lines.nth(i).evaluate((e) => { const s = getComputedStyle(e); return [s.backgroundColor, s.textDecorationLine, s.color, s.outlineStyle === 'none' ? 'no frame' : `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`].join(' | '); });
  const rest = await look(0);
  const [hover, press, focus] = [new Set<string>(), new Set<string>(), new Set<string>()];
  const n = await lines.count();
  expect(n).toBe(12);
  for (let i = 0; i < n; i++) {
    expect(await look(i)).toBe(rest);
    await lines.nth(i).hover();
    hover.add(await look(i));
    await page.mouse.down();
    press.add(await look(i));
    await page.mouse.up();
    await expect(page.locator('.nav-menu')).toHaveAttribute('open', '');
  }
  await page.mouse.move(5, 890);
  await page.locator('.nav-menu summary').focus();
  for (let i = 0; i < n; i++) { await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab'); focus.add(await look(i)); }
  for (const [name, looks] of [['hover', hover], ['press', press], ['focus', focus]] as const) { expect([...looks], name).toHaveLength(1); expect([...looks][0], name).not.toBe(rest); }
  expect(new Set([...hover, ...press, ...focus]).size).toBe(3);
});

test('a window lower than the menu scrolls it inside, down to the last line', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 480 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/how/');
  await open(page);
  const last = page.locator('.nav-menu__theme button');
  const bottom = async () => { const b = await last.boundingBox(); return b!.y + b!.height; };
  expect(await bottom()).toBeGreaterThan(480);
  // The wheel of a person, not a script: a script scrolls a box that a person cannot. The page behind stays where it is.
  await page.mouse.move(195, 300);
  await page.mouse.wheel(0, 600);
  await expect.poll(bottom).toBeLessThanOrEqual(480);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await last.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('the menu closes at a choice, at Escape, at a press outside and when the focus moves on; the focus goes back to its icon', async ({ page, browserName }) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/how/');
    const menu = page.locator('.nav-menu');
    const summary = menu.locator('summary');
    const theme = page.locator('.nav-menu__theme button');
    const opened = async () => { await open(page); await expect(menu).toHaveAttribute('open', ''); };
    // A press on the paper of the list is no choice; a press outside closes.
    await opened();
    await page.locator('.nav-menu__list').click({ position: { x: 4, y: 3 } });
    await expect(menu).toHaveAttribute('open', '');
    await page.mouse.click(4, 700);
    await expect(menu).not.toHaveAttribute('open', '');
    await expect(summary).toBeFocused();
    await opened();
    await theme.focus();
    await page.keyboard.press('Escape');
    await expect(menu).not.toHaveAttribute('open', '');
    await expect(summary).toBeFocused();
    // A choice that stays on the page.
    await opened();
    await theme.click();
    await expect(menu).not.toHaveAttribute('open', '');
    await expect(summary).toBeFocused();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    // The keyboard walks past the last line: the button is next, and the list does not stay over the page.
    await opened();
    await theme.focus();
    await page.keyboard.press(tab);
    await expect(page.locator('.connect')).toBeFocused();
    await expect(menu).not.toHaveAttribute('open', '');
    // Something else is pressed: the menu closes and leaves the focus there.
    await settled(page);
    await page.goto('/install/');
    await open(page);
    await stepped(page);
    const line = page.locator('summary:has(h3#claude-code)');
    await line.evaluate((el) => el.scrollIntoView({ block: 'end' })); // clear of the open list, so the tool has no need to move the page
    const at = await page.evaluate(() => scrollY);
    await line.click({ position: { x: 10, y: 20 } });
    await expect(page.locator('.nav-menu')).not.toHaveAttribute('open', '');
    await expect(page.locator('details:has(h3#claude-code)')).toHaveAttribute('open', '');
    await settled(page);
    expect(await page.evaluate(() => scrollY), 'the page stays under the press').toBe(at);
    await page.evaluate(() => localStorage.clear());
  }
});

test('«back» closes an open menu and leaves the reader on the page, where he was; a second «back» leaves it', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/about/');
    await page.goto('/how/');
    await page.evaluate(() => scrollTo(0, 900));
    const menu = page.locator('.nav-menu');
    await open(page);
    await stepped(page);
    await expect(menu).toHaveAttribute('open', '');
    await page.goBack();
    await expect(menu).not.toHaveAttribute('open', '');
    await expect(page).toHaveURL('/how/');
    expect(await page.evaluate(() => scrollY)).toBe(900);
    await page.goBack();
    await expect(page).toHaveURL('/about/');
  }
});

// Safari reads the scroll mode of a step after `popstate`: given back too early, it took the reader to the place where he had opened the menu.
test('a reader who scrolls under the open menu stays where he is, however it closes; from another page he comes back to his place', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/how/');
    const menu = page.locator('.nav-menu');
    const place = () => page.evaluate(() => scrollY);
    const ways = { Escape: () => page.keyboard.press('Escape'), icon: () => open(page), outside: () => page.mouse.click(4, 780), back: () => page.goBack() };
    for (const [name, shut] of Object.entries(ways)) {
      await page.evaluate(() => scrollTo(0, 100));
      await open(page);
      await stepped(page);
      await page.evaluate(() => scrollTo(0, 1400));
      await shut();
      await expect(menu).not.toHaveAttribute('open', '');
      await settled(page);
      await page.waitForTimeout(60); // the browser moves a page a moment after the step
      expect(await place(), `${name} at ${width}`).toBe(1400);
    }
    await page.goto('/about/');
    await page.goBack();
    await expect(page).toHaveURL('/how/');
    await expect.poll(place, `the way back at ${width}`).toBe(1400);
  }
});

test('a menu closed in any other way leaves no step behind: one «back» leaves the page, and from a page of the menu it comes back here', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/about/');
  await page.goto('/how/');
  await page.evaluate(() => scrollTo(0, 900));
  const menu = page.locator('.nav-menu');
  for (const shut of [() => page.keyboard.press('Escape'), () => open(page), () => page.mouse.click(4, 780)]) {
    await open(page);
    await stepped(page);
    await expect(menu).toHaveAttribute('open', '');
    await shut();
    await expect(menu).not.toHaveAttribute('open', '');
    await settled(page);
    expect(await page.evaluate(() => scrollY)).toBe(900);
  }
  // Opened and shut faster than the history follows: the menu ends as the last press left it.
  await open(page); await open(page); await open(page);
  await expect(menu).toHaveAttribute('open', '');
  await page.waitForTimeout(150);
  await expect(menu).toHaveAttribute('open', '');
  await page.locator('.nav-menu__list a[href="/russia/"]').click();
  await expect(page).toHaveURL('/russia/');
  await page.goBack();
  await expect(page).toHaveURL('/how/');
  await expect(page.locator('.nav-menu')).not.toHaveAttribute('open', '');
  await page.goBack();
  await expect(page).toHaveURL('/about/');
});

test('the line under the header shows once the page has gone under it, and leaves at the top', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/how/');
  const line = () => page.locator('.site-header').evaluate((e) => getComputedStyle(e).borderBottomColor);
  expect(await line()).toBe('rgba(0, 0, 0, 0)');
  await page.evaluate(() => scrollTo(0, 400));
  await expect.poll(line).not.toBe('rgba(0, 0, 0, 0)');
  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(line).toBe('rgba(0, 0, 0, 0)');
});

test('«you are here» is weight and nothing else, on the page of that name and on no other', async ({ page }) => {
  const mark = (e: Element) => { const s = getComputedStyle(e); return [s.fontWeight, s.textDecorationLine, s.borderBottomWidth, getComputedStyle(e, '::after').content]; };
  await page.setViewportSize({ width: 1440, height: 800 });
  for (const slug of NAV) {
    await page.goto(`/${slug}/`);
    const here = page.locator('.site-header__nav [aria-current="page"]');
    await expect(here).toHaveText(title(slug, 'ru'));
    expect(await here.evaluate(mark)).toEqual(['600', 'none', '0px', 'none']);
  }
  for (const slug of MENU_PAGES) {
    await page.goto(`/${slug}/`);
    await expect(page.locator('.site-header [aria-current]'), slug).toHaveCount(1);
    await open(page);
    const here = page.locator('.nav-menu__list [aria-current="page"]');
    await expect(here).toHaveText(title(slug, 'ru'));
    expect(await here.evaluate(mark)).toEqual(['600', 'none', '0px', 'none']);
  }
  // The installation is not a line of the menu: its page is said on the button, which looks as everywhere.
  await page.goto('/install/');
  await expect(page.locator('.site-header [aria-current]')).toHaveCount(1);
  await expect(page.locator('.site-header .connect')).toHaveAttribute('aria-current', 'page');
  // A page that has no line in the header is marked in the footer alone: bold words of another page would say that he is there.
  for (const path of ['/ai-text/', '/new/', '/changelog/', '/privacy/', '/security/', '/', '/404.html']) {
    await page.goto(path);
    await expect(page.locator('.site-header [aria-current]'), path).toHaveCount(0);
  }
});

test('the footer marks the page the visitor is on, whatever the page', async ({ page }) => {
  for (const { slug } of PAGES.filter((p) => p.slug !== 'dashboard')) {
    await page.goto(`/${slug}/`);
    const here = page.locator('.site-footer [aria-current="page"]');
    await expect(here, slug).toHaveCount(1);
    await expect(here, slug).toHaveAttribute('href', `/${slug}/`);
    expect(await here.evaluate((a) => getComputedStyle(a).fontWeight), slug).toBe('600');
  }
  await page.goto('/');
  await expect(page.locator('.site-footer [aria-current]')).toHaveCount(0);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the menu opens and closes by a press and leads to its pages; no entry that cannot work', async ({ page }) => {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/how/');
      const summary = page.locator('.nav-menu summary');
      await summary.click();
      expect(await seen(page, '.nav-menu__list a, .nav-menu__list button')).toEqual([...(width < 1024 ? ROW : []), ...LINES, ...ACTS.slice(0, -1)]);
      await summary.click();
      await expect(page.locator('.nav-menu__list')).toBeHidden();
      await summary.click();
      await page.locator('.nav-menu__list a[href="/russia/"]').click();
      await expect(page).toHaveURL('/russia/');
    }
  });
});

test('the footer: every page of the site once, in four named groups, the two legal papers beside the publisher', async ({ page }) => {
  await page.goto('/');
  const groups = page.locator('.site-footer__nav > div');
  await expect(groups.locator('.label')).toHaveText(['Начать', 'Разобраться', 'Проект', 'Для компаний']);
  const links = await groups.evaluateAll((gs) => gs.map((g) => [...g.querySelectorAll('ul a')].map((a) => [a.getAttribute('href'), a.textContent])));
  expect(links).toEqual(FOOTER.map((g) => g.links.map((s) => [`/${s}/`, inFooter(s, 'ru')])));
  expect(FOOTER.flatMap((g) => g.links).concat(LEGAL).sort()).toEqual(PAGES.map((p) => p.slug).filter((s) => s !== 'dashboard').sort());
  expect(await page.locator('.legal a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(['/terms/', '/privacy/']);
  await expect(page.locator('.legal')).toContainText('ИП Камышев Арсений Сергеевич');
  for (const g of FOOTER) await expect(page.getByRole('list', { name: g.ru })).toHaveCount(1);
  for (const width of [320, 768, 1120, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const boxes = await page.locator('.site-footer__nav ul a, .legal a').evaluateAll((as) => as.map((a) => a.getBoundingClientRect()).map((r) => [r.left, r.right, r.height]));
    for (const [left, right, height] of boxes) { expect(left >= 0 && right <= width).toBe(true); expect(height).toBeGreaterThanOrEqual(48); }
  }
});

test('every page ends with the thought of the site, seen once: beside the button where the page has one, in the footer where it has not', async ({ page }) => {
  for (const { slug } of [{ slug: '' }, ...PAGES.filter((p) => p.slug !== 'dashboard')]) {
    await page.goto(slug ? `/${slug}/` : '/');
    const said = page.locator('.end .lead, .site-footer__thought').filter({ visible: true });
    await expect(said, slug).toHaveCount(1);
    await expect(said, slug).toHaveText(/^С\sправилами ru-text ваш ИИ поправит русский текст и\sобъяснит каждую правку\.$/);
  }
});
