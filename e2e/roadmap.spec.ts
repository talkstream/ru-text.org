// The roadmap in both languages, on the built site. What every Russian inner page is held to is in inner.spec.ts; here are the
// English page, the agreement of the two, and what neither may say (src/lib/roadmap-guard.ts, whose red cases are in tests/).
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { existsSync, readFileSync } from 'node:fs';
import { ACCENT, ROADMAP_MARKS, accentCensus, strayRed } from './census';
import { DISCLAIMER, PAIRS, PATH, PLACES, RELEASES, WAYS } from '../src/data/roadmap';
import { facts, grouped, longDate } from '../src/lib/roadmap';
import { RULES, guard, privateRules } from '../src/lib/roadmap-guard';

const PAGES = [['ru', '/roadmap/'], ['en', '/en/roadmap/']] as const;
const LOCAL = new URL('../.private-denylist.roadmap', import.meta.url);
const local = existsSync(LOCAL) ? privateRules(readFileSync(LOCAL, 'utf8')) : [];

/** What must be the same whatever the language: rows, marks and states in their order. */
const shape = (page: Page) => page.evaluate(() => {
  const all = (s: string) => [...document.querySelectorAll(s)];
  return {
    path: all('.rm-path li').map((l) => `${l.getAttribute('data-from')} ${l.getAttribute('data-state')}`),
    releases: all('section[aria-labelledby="releases"] .rows > div').map((d) => !!d.querySelector('.rows__facts')),
    ways: all('section[aria-labelledby="integrations"] .rows > div').map((d) => d.querySelectorAll('.pair dt').length),
    flow: all('.rm-flow li').map((l) => l.getAttribute('data-from')),
    heads: all('main thead .rm-mark').map((m) => m.className.replace('rm-mark ', '')),
    pairs: all('.rm-pairs tbody tr').length,
    places: all('.rm-places tbody').map((b) => [...b.querySelectorAll('.rm-place')].map((r) => [...r.querySelectorAll('td')].map((c) => (c.classList.contains('rm-none') ? 0 : 1)).join(''))),
    numbers: all('.rm-numbers .headline').map((n) => (n.textContent ?? '').replace(/\D/g, '')),
    sections: all('main section').map((s) => s.getAttribute('aria-labelledby')),
    links: all('main a').map((a) => a.getAttribute('href')),
  };
});

test('the two pages agree in rows, marks, numbers, sections and links, and carry what the data holds', async ({ page }) => {
  await page.goto(PAGES[0][1]);
  const ru = await shape(page);
  await page.goto(PAGES[1][1]);
  expect(await shape(page)).toEqual(ru);
  expect(ru.path).toHaveLength(PATH.length);
  expect(ru.releases).toHaveLength(RELEASES.length);
  expect(ru.ways).toHaveLength(WAYS.length);
  expect(ru.places.map((g) => g.length)).toEqual(PLACES.map((g) => g.rows.length));
  expect(ru.numbers).toEqual([facts.rulesOver, facts.places.length, facts.stars].map(String));
  expect(ru.pairs).toBe(PAIRS.length);
});

test('the text of both tables stands on the edges of what is over them', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/roadmap/');
  for (const id of ['next', 'connect']) await page.locator(`.fold:has(h3#${id}) summary`).click();
  const lefts = (s: string) => page.locator(s).evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
  const [text] = await lefts('section[aria-labelledby="releases"] .rows > div:first-child > dd:last-child');
  expect(Math.abs((await lefts('.rm-pairs tbody tr:first-child td'))[0] - text)).toBeLessThanOrEqual(1);
  const steps = await lefts('.rm-flow li');
  const cells = await lefts('.rm-places tbody:nth-of-type(1) .rm-place:nth-child(2) > *');
  expect(cells).toHaveLength(steps.length);
  cells.forEach((x, i) => expect(Math.abs(x - steps[i]), String(i)).toBeLessThanOrEqual(1));
});

// On a phone «Уже работает» stood on a line of its own and read as the heading of all five, 3.1 too; the scheme had drawn arrows, and on this site an
// arrow is a link.
test('on a phone the five stations stand on one line, «Сейчас» first; the four steps of the scheme are counted and have no arrows', async ({ page }) => {
  for (const [path, first, wide] of [['/roadmap/', 'Сейчас', 'Уже работает'], ['/en/roadmap/', 'Now', 'Works today']] as const) {
    await page.goto(path);
    for (const width of [320, 360, 390, 600, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => document.fonts.ready);
      const heads = await page.locator('.rm-heads > *').evaluateAll((es) => es.map((e) => { const t = [...e.querySelectorAll('span')].find((s) => s.getClientRects().length) ?? e; const range = document.createRange(); range.selectNodeContents(t); const r = range.getBoundingClientRect(); return { text: t.textContent, left: r.left, right: r.right, bottom: Math.round(r.bottom) }; }));
      expect(heads.map((h) => h.text)[0], `${path} ${width}`).toBe(width <= 600 ? first : wide);
      expect(new Set(heads.map((h) => h.bottom)).size, `${path} ${width}`).toBe(1);
      heads.slice(1).forEach((h, i) => expect(h.left - heads[i].right, `${path} ${width} ${h.text}`).toBeGreaterThanOrEqual(8));
    }
    const steps = page.locator('.rm-flow li');
    expect(await steps.locator('h3').evaluateAll((hs) => hs.map((h) => h.textContent!.slice(0, 2)))).toEqual(['1.', '2.', '3.', '4.']);
    expect(await steps.evaluateAll((ls) => ls.flatMap((l) => ['::before', '::after'].map((p) => getComputedStyle(l, p).content)).filter((c) => c !== 'none' && c !== 'normal'))).toEqual([]);
  }
});

// The graph is the accepted one; under it air parts the rows, the scheme has no frames, and a
// mark stands once, in the head of its column.
test('under the graph there is no line, no frame and no mark but in the heads of two tables; what repeats is folded, not gone', async ({ page }) => {
  for (const [locale, path] of PAGES) for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    for (const id of ['next', 'connect']) {
      const fold = page.locator(`.fold:has(h3#${id})`);
      await expect(fold, `${id} is folded`).not.toHaveAttribute('open', '');
      await expect(fold.locator('table')).toBeHidden();
      await fold.locator('summary').click();
      await expect(fold.locator('table')).toBeVisible();
    }
    const found = await page.evaluate(() => {
      const edges = [...document.querySelectorAll('main section:not([aria-labelledby="roadmap"]) *')].filter((e) => {
        const c = getComputedStyle(e);
        return !e.matches('.rm-mark, svg, svg *') && !e.closest('.vh') && ['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(c.getPropertyValue(`border-${s.toLowerCase()}-width`)) > 0 && c.getPropertyValue(`border-${s.toLowerCase()}-style`) !== 'none');
      });
      return { edges: edges.map((e) => `${e.tagName}.${e.className}`), marks: document.querySelectorAll('main section:not([aria-labelledby="roadmap"]) .rm-mark').length, heads: document.querySelectorAll('main thead .rm-mark').length };
    });
    expect(found, `${path} at ${width}`).toEqual({ edges: [], marks: 5, heads: 5 });
    const text = ((await page.locator('main').textContent()) ?? '').replace(/\s+/g, ' ');
    for (const s of [...PAIRS.flatMap((p) => [p.title, p.now, p.next]), ...PLACES.flatMap((g) => [g.group, ...g.rows.map((r) => r.name)])]) expect(text).toContain(s[locale].replace(/\{cases\}/, String(facts.cases)).replace(/\s+/g, ' '));
  }
});

for (const [locale, path] of PAGES) {
  test(`${path} says nothing it must not, title and description included`, async ({ page }) => {
    await page.goto(path);
    const text = [await page.title(), await page.locator('meta[name="description"]').getAttribute('content'), await page.locator('main').evaluate((m) => m.textContent)].join('\n');
    const dates = [longDate(facts.numbersOn, locale)];
    expect(guard({ text, disclaimer: DISCLAIMER[locale], dates, rules: [...RULES, ...local] })).toEqual([]);
    expect(text).toContain(grouped(facts.rulesOver, locale));
    expect(text).toContain(dates[0]);
  });

  test(`${path} is linked from the footer, from the page about the project and, once, from the menu of the header`, async ({ page }) => {
    await page.goto(locale === 'ru' ? '/about/' : '/en/about/');
    await expect(page.locator(`main a[href="${path}"]`)).toHaveCount(1);
    await expect(page.locator(`.site-footer a[href="${path}"]`)).toHaveCount(1);
    await expect(page.locator(`.nav-menu__list a[href="${path}"]`)).toHaveCount(1);
    await expect(page.locator(`.site-header a[href="${path}"]`)).toHaveCount(1);
  });
}

test('sitemap.xml and llms.txt name the page', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  for (const [, path] of PAGES) expect(xml).toContain(`<loc>https://ru-text.org${path}</loc>`);
  expect(await (await request.get('/llms.txt')).text()).toContain('(https://ru-text.org/en/roadmap/)');
});

for (const width of [390, 1440]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`/en/roadmap/ axe A and AA, accent in the marks only: ${width}, ${scheme} theme`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/en/roadmap/');
      const found = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(found.violations.map((v) => v.id)).toEqual([]);
      expect(strayRed(await accentCensus(page, ACCENT[scheme]), ROADMAP_MARKS)).toEqual([]);
    });
  }
}

for (const width of [320, 360, 390, 600, 601, 768, 1119, 1120, 1440]) {
  test(`both pages stay inside ${width}, no word of a cell is cut and no «ru-text» is broken`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const [, path] of PAGES) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const out = await page.evaluate(() => {
        const w = document.documentElement.clientWidth;
        const bad: string[] = [];
        document.querySelectorAll('main *').forEach((e) => { if (!e.closest('.vh') && e.getBoundingClientRect().right > w + 0.5) bad.push(`wide: ${(e.textContent ?? '').trim().slice(0, 30)}`); });
        const walker = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
          for (const m of n.data.matchAll(/ru-text|[^\s\u00A0-]+/g)) {
            const r = document.createRange();
            r.setStart(n, m.index);
            r.setEnd(n, m.index + m[0].length);
            if (new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size > 1) bad.push(`broken: ${m[0]}`);
          }
        }
        return bad.slice(0, 5);
      });
      expect(out, `${path} at ${width}`).toEqual([]);
    }
  });
}
