// The English half of the site. The laws of a page (layout, pressing, attention, the funnel) are read on both languages in their own suites; here is what
// only two languages can get wrong: the way from one to the other, the names, the words of the buttons, and that a page keeps its reader in his language.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { ACCENT, ENDS, ROADMAP_MARKS, accentCensus, strayRed } from './census';
import { EXAMPLE } from '../src/data/example';
import { INSTALL_ANCHORS } from '../src/lib/anchors';
import { LINE, PHRASE } from '../src/lib/copy';
import { FOOTER, MENU, NAV, PAGES, THOUGHT, inFooter, title } from '../src/lib/pages';

const SLUGS = ['', ...PAGES.map((p) => p.slug)];
const at = (slug: string) => `/en/${slug ? `${slug}/` : ''}`;
const plain = (t: string | null) => (t ?? '').replace(/[\s\u00a0\u202f]+/g, ' ').trim();
const open = async (page: Page, path: string) => { await page.goto(path); await page.evaluate(() => document.fonts.ready); };
const unfold = (page: Page) => page.evaluate(() => {
  document.querySelectorAll<HTMLDetailsElement>('main details').forEach((d) => { d.open = true; });
  document.querySelectorAll<HTMLElement>('[data-for]').forEach((e) => { e.hidden = false; });
});

for (const slug of SLUGS) {
  for (const [width, scheme] of [[390, 'light'], [1440, 'dark']] as const) {
    test(`${at(slug)} axe A and AA, red only for the main action and an error: ${width}, ${scheme} theme`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme });
      await open(page, at(slug));
      await page.evaluate(() => document.querySelectorAll<HTMLDetailsElement>('main details').forEach((d) => { d.open = true; }));
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
      expect(strayRed(await accentCensus(page, ACCENT[scheme]), slug === 'roadmap' ? ROADMAP_MARKS : [])).toEqual([]);
      const red = slug === '' || slug === 'b2b' || slug === 'check' ? 2 : slug === 'install' || slug === 'connect' || slug === 'dashboard' || ENDS.includes(`${slug}/`) ? 1 : 0;
      await expect(page.locator('main .btn--primary:visible')).toHaveCount(red);
    });
  }
  for (const [width, faces] of [[320, 'web font'], [320, 'fallback face'], [390, 'web font'], [768, 'web font'], [1440, 'web font']] as const) {
    test(`${at(slug)} stays inside the window at ${width}, ${faces}`, async ({ page }) => {
      if (faces === 'fallback face') await page.route(/\.woff2?(\?.*)?$/, (route) => route.abort());
      await page.setViewportSize({ width, height: 900 });
      await page.goto(at(slug));
      await unfold(page);
      if (faces === 'web font') await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => {
        const w = document.documentElement.clientWidth;
        return [...document.querySelectorAll('body *')].filter((e) => !e.closest('.vh, .skip')).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.right > w + 0.5; }).map((e) => `${e.tagName.toLowerCase()}: ${(e.textContent ?? '').trim().slice(0, 40)}`).slice(0, 4);
      })).toEqual([]);
    });
  }
}

// The name has a hyphen and never breaks on it; neither does a range of numbers. The phone widths are swept densely, as for the Russian pages (inner.spec.ts).
for (const width of [320, 344, 360, 375, 390, 414, 428, 456, 470, 500, 540, 600, 768, 1024, 1440]) {
  test(`no «ru-text» and no range of numbers is broken across lines at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of SLUGS) {
      await open(page, at(slug));
      await unfold(page);
      expect(await page.evaluate(() => {
        const out: string[] = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const text = n as Text;
          if (text.parentElement!.closest('script, style, pre, .vh')) continue;
          for (const m of text.data.matchAll(/ru-text|(?<![\d.])\d+[–-]\d+/g)) {
            const rg = document.createRange();
            rg.setStart(text, m.index);
            rg.setEnd(text, m.index + m[0].length);
            if ([...rg.getClientRects()].filter((r) => r.width > 0).length > 1) out.push(text.data.slice(Math.max(0, m.index - 20), m.index + 27));
          }
        }
        return out;
      }), `${at(slug)} at ${width}`).toEqual([]);
    }
  });
}

test('a page in one language leads to the same page in the other, from the menu and in the head, and back', async ({ page }) => {
  for (const slug of SLUGS) {
    for (const [here, there, lang] of [[`/${slug ? `${slug}/` : ''}`, at(slug), 'en'], [at(slug), `/${slug ? `${slug}/` : ''}`, 'ru']] as const) {
      await page.goto(here);
      await expect(page.locator('html'), here).toHaveAttribute('lang', lang === 'en' ? 'ru' : 'en');
      const link = page.locator('.nav-menu__list a[hreflang]');
      await expect(link, here).toHaveAttribute('href', there);
      await expect(link, here).toHaveAttribute('lang', lang);
      if (slug === 'dashboard') continue; // out of the index: no pair in its head
      await expect(page.locator(`link[rel="alternate"][hreflang="${lang}"]`), here).toHaveAttribute('href', `https://ru-text.org${there}`);
    }
  }
});

test('an English page keeps its reader in English: every link inside the site leads to an English page', async ({ page }) => {
  for (const slug of SLUGS) {
    await page.goto(at(slug));
    await unfold(page);
    const links = await page.locator('main a[href^="/"], .site-footer a[href^="/"], .site-header a[href^="/"]:not([hreflang])').evaluateAll((as) => as.map((a) => [a.textContent, a.getAttribute('href')!]));
    // One link leaves the language and says so in it: «Русская версия» of the policy and of the terms, to the same page.
    expect(links.filter(([, h]) => !h!.startsWith('/en/')), at(slug)).toEqual(['privacy', 'terms'].includes(slug) ? [['Русская версия', `/${slug}/`]] : []);
    expect(links.length, at(slug)).toBeGreaterThan(10);
  }
});

test('one name for a page: its h1, the menu, the footer; the thought of the site ends every page, seen once', async ({ page }) => {
  for (const slug of SLUGS) {
    await page.goto(at(slug));
    const h1 = plain(await page.locator('h1').textContent());
    if (slug === '') expect(h1).toBe('“Proofread my Russian”');
    else if (slug === 'b2b') expect(h1).toBe('I will build ru-text into the work of your team');
    else expect(h1).toBe(title(slug, 'en'));
    const said = page.locator('.end .lead, .site-footer__thought').filter({ visible: true });
    await expect(said, at(slug)).toHaveCount(1);
    await expect(said, at(slug)).toHaveText(THOUGHT.en);
  }
  await page.goto('/en/');
  await page.locator('.nav-menu > summary').click();
  expect((await page.locator('.nav-menu__list a').allTextContents()).map(plain)).toEqual([...NAV.map((s) => title(s, 'en')), ...MENU.map((s) => title(s, 'en')), 'GitHub', 'Русский']);
  expect((await page.locator('.site-footer__nav a').allTextContents()).map(plain)).toEqual(FOOTER.flatMap((g) => g.links.map((s) => inFooter(s, 'en'))));
});

test('/en/: a press on a marked place shows its reason in English; the paragraph is Russian and says so', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('.ex__par').first()).toHaveAttribute('lang', 'ru');
  await expect(page.locator('.ex .spot')).toHaveCount(EXAMPLE.spots.length);
  for (const [i, name] of ['An empty opening', 'A hyphen in place of a dash', 'A false contrast', 'Officialese', 'A range', 'Quotation marks'].entries()) {
    await page.locator('.ex .spot').nth(i).click();
    const note = page.locator('.ex__notes li:visible');
    await expect(note).toHaveCount(1);
    await expect(note.locator('h4')).toHaveText(name);
    await expect(note.locator('a')).toHaveAttribute('href', new RegExp(`^/en/(rules|ai-text)/#${EXAMPLE.spots[i].at}$`));
  }
  await expect(page.locator('#thai')).toHaveText('ภาษาไทย');
  await expect(page.locator('p[lang="th"]')).toContainText('ru-text');
  await expect(page.locator('p[lang="th"] a')).toHaveAttribute('href', '/en/install/');
});

test('what is copied is Russian, what the button says is English', async ({ page, context, browserName }) => {
  // Chromium alone lets a test read the clipboard; the words of the button are read in both engines.
  const reads = browserName === 'chromium';
  if (reads) await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const copied = async (want: string | RegExp) => { if (reads) expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(typeof want === 'string' ? new RegExp(`^${want.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) : want); };
  await page.goto('/en/how/');
  const line = page.locator('#modes ~ .copy, .codebox .copy').first();
  await expect(line).toHaveText('Copy the line');
  await line.click();
  await expect(line).toHaveText('Copied');
  await copied(LINE);
  await expect(line).toHaveText('Copy the line', { timeout: 4000 });
  await page.goto('/en/install/#way-agent');
  await page.locator('#way-agent .copy').first().click();
  await copied(PHRASE);
  await page.getByRole('button', { name: 'Alice, GigaChat, DeepSeek' }).click();
  await page.locator('#way-chat .btn--primary').click();
  await copied(/^Ты редактор русского текста\./);
});

test('/en/install/: every platform opens by its address, says its terms, its source and the day in English', async ({ page }) => {
  for (const id of INSTALL_ANCHORS) {
    await page.goto('about:blank');
    await page.goto(`/en/install/#${id}`);
    const fold = page.locator(`details:has(h3#${id})`);
    await expect(fold, id).toHaveAttribute('open', '');
    await expect(fold.locator('.fold__body > p').first(), id).toContainText(/^Cost and access\. /);
    const last = plain(await fold.locator('.fold__body > :last-child').innerText());
    expect(last, id).toMatch(/^((Works|Installs) in \S.* \d+\.\d+\.\d+\. |The ClawHub catalogue has version \d+\.\d+\.\d+\. )?Sources?: .+\. As of \d{1,2} [A-Z][a-z]+ 20\d\d\.$/);
    expect(last.startsWith('Works in'), id).toBe(id === 'claude-code');
  }
});

// The policy and the terms are the plugin's own files: every word of the file stands on the page, in its order, and no other.
for (const [slug, file] of [['privacy', 'PRIVACY_POLICY.md'], ['terms', 'TERMS.md']] as const) {
  test(`/en/${slug}/ is ${file} word for word`, async ({ page }) => {
    await page.goto(`/en/${slug}/`);
    const words = (s: string) => s.match(/[\p{L}\p{N}§]+/gu) ?? [];
    const md = readFileSync(join(process.env.PLUGIN_DIR ?? new URL('../plugin-src', import.meta.url).pathname, file), 'utf8').replace(/^# .*\n/, '').replace(/\]\([^)]*\)/g, ']');
    expect(words(await page.locator('main .prose').evaluate((e) => (e as HTMLElement).innerText))).toEqual(words(md));
  });
}
