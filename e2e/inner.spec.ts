// The inner pages (RU) and the stubs of the English ones: a heading and a title of their own, readable without
// JavaScript, axe in both themes at 390 and 1440, no horizontal scroll, the accent census, the anchors the home
// page links to, the SEO files, and the head of every page. Runs on the built site (the real build, not a preview).
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ACCENT, ENDS, ROADMAP_MARKS, accentCensus, strayRed } from './census';
import { CHANGES } from '../src/data/changes-ru';
import { CHAT_RULES } from '../src/data/chat-rules';
import { SOURCES } from '../src/data/sources';
import { NAMES } from '../src/data/typography';
import { INSTALL_ANCHORS, RULES_ANCHORS } from '../src/lib/anchors';
import { COUNT, PHRASE, PLATFORM_LABELS } from '../src/lib/copy';
import ANSWER from '../src/data/answer.json' with { type: 'json' };
import { title, type Slug } from '../src/lib/pages';
import { updatedDate } from '../src/lib/seo';
import { LEAD, LEGENDS, LOCAL, MARKS, PLATFORMS, RUSSIA_APPROVED } from '../src/data/russia';
import { colour } from './colours';

const RU = ['install', 'check', 'connect', 'how', 'rules', 'ai-text', 'russia', 'law', 'about', 'roadmap', 'new', 'changelog', 'privacy', 'terms', 'security', 'support'] as const;
const EN_ALL = [...RU, 'b2b'] as const;
/** The platforms of /install/ are folded (step 4.8): what is inside is measured open, or a check would pass over most of the page. */
const unfold = (page: Page) => page.evaluate(() => document.querySelectorAll<HTMLDetailsElement>('main details').forEach((d) => { d.open = true; }));
const axe = async (page: Page) => (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze())
  .violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  for (const slug of RU) {
    test(`/${slug}/ reads: one h1, a title that is not the h1, text under the heading`, async ({ page }) => {
      await page.goto(`/${slug}/`);
      await expect(page.locator('h1')).toHaveCount(1);
      const h1 = (await page.locator('h1').innerText()).trim();
      expect(h1.length).toBeGreaterThan(2);
      expect(await page.title()).not.toBe(h1);
      expect((await page.locator('main').innerText()).length).toBeGreaterThan(300);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{40,}/);
    });
  }
});

for (const slug of RU) {
  for (const width of [390, 1440]) {
    for (const scheme of ['light', 'dark'] as const) {
      test(`/${slug}/ axe A and AA, ${width}, ${scheme} theme`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(`/${slug}/`);
        await unfold(page);
        await page.waitForTimeout(200); // the chevrons of the folds finish their turn
        expect(await axe(page)).toEqual([]);
      });

      test(`/${slug}/ red only for the main action and an error: ${width}, ${scheme} theme`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(`/${slug}/`);
        await unfold(page);
        // Red is the main action and an error in an example; on /roadmap/ also the marks of what is to come.
        expect(strayRed(await accentCensus(page, ACCENT[scheme]), slug === 'roadmap' ? ROADMAP_MARKS : [])).toEqual([]);
        // /install/ has a main action, the red button of the chosen way; the pages that explain, and /security/, end with the way to it.
        const ends = ENDS.includes(`${slug}/`);
        await expect(page.locator('.btn--primary:visible')).toHaveCount(slug === 'check' ? 2 : slug === 'install' || slug === 'connect' || ends ? 1 : 0);
      });
    }
  }
  for (const width of [320, 360, 375, 390, 768, 1440]) {
    test(`/${slug}/ has no horizontal scroll at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${slug}/`);
      await unfold(page);
      // The measure is taken once the web font is in: the fallback face has other widths (the panel 4.3f caught the page between the two).
      await page.evaluate(() => document.fonts.ready);
      const m = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
      expect(m.s).toBe(m.c);
    });
  }
}

// What the page itself puts in the column, from 320 up, with the web font and on the fallback face (the files of the font are refused).
// The header has its own checks (header.spec.ts); since step 4.8 it fits a 320 px phone.
for (const slug of RU) {
  for (const faces of ['web font', 'fallback face'] as const) {
    for (const width of [320, 360, 375, 390]) {
      test(`/${slug}/ main stays inside the viewport at ${width}, ${faces}`, async ({ page }) => {
        if (faces === 'fallback face') await page.route(/\.woff2?(\?.*)?$/, (route) => route.abort());
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${slug}/`);
        await unfold(page);
        if (faces === 'web font') await page.evaluate(() => document.fonts.ready);
        const out = await page.evaluate(() => {
          const w = document.documentElement.clientWidth;
          const wide: string[] = [];
          document.querySelectorAll('main *').forEach((e) => {
            const r = e.getBoundingClientRect();
            if (r.width > 0 && r.right > w + 0.5) wide.push(`${e.tagName.toLowerCase()} ${Math.round(r.right)}px: ${(e.textContent ?? '').trim().slice(0, 30)}`);
          });
          return wide.slice(0, 5);
        });
        expect(out, `/${slug}/ reaches beyond ${width}px`).toEqual([]);
      });
    }
  }
}

// The h1 of a page is not wider than its column, with the web font and without it.
for (const faces of ['web font', 'fallback face'] as const) {
  for (const width of [320, 360, 375, 390, 600]) {
    test(`the h1 of every inner page is not wider than its column at ${width}, ${faces}`, async ({ page }) => {
      if (faces === 'fallback face') await page.route(/\.woff2?(\?.*)?$/, (route) => route.abort());
      await page.setViewportSize({ width, height: 900 });
      for (const slug of RU) {
        await page.goto(`/${slug}/`);
        if (faces === 'web font') await page.evaluate(() => document.fonts.ready);
        const m = await page.evaluate(() => {
          const h = document.querySelector('main h1') as HTMLElement;
          const box = h.parentElement as HTMLElement;
          return { s: h.scrollWidth, c: h.clientWidth, col: box.clientWidth };
        });
        expect(m.s, `/${slug}/ h1 content ${m.s}px in a box of ${m.c}px (column ${m.col}px)`).toBeLessThanOrEqual(m.c);
      }
    });
  }
}

test('a page is called by one name: its h1, the line of the menu and of the footer, every link inside a text', async ({ page }) => {
  const plain = (t: string | null) => (t ?? '').replace(/[\s\u00a0]+/g, ' ').replace(/\u00ad/g, '').trim();
  const NAMED = [...RU, 'b2b'] as Slug[];
  for (const slug of RU) {
    await page.goto(`/${slug}/`);
    expect(plain(await page.locator('h1').textContent()), slug).toBe(plain(title(slug, 'ru')));
  }
  const wrong: string[] = [];
  for (const path of ['', ...NAMED.map((s) => `${s}/`)]) {
    await page.goto(`/${path}`);
    // «…» round a name says that a page is meant; an address with a part of a page may call the part.
    for (const [href, text] of await page.locator('main a[href^="/"]').evaluateAll((as) => as.map((a) => [a.getAttribute('href')!, a.textContent ?? '']))) {
      const slug = NAMED.find((s) => href === `/${s}/`);
      if (slug && /^«/.test(text) && plain(text) !== `«${plain(title(slug, 'ru'))}»`) wrong.push(`/${path}: ${href} is called ${text}`);
    }
    const body = plain(await page.locator('main').innerText());
    for (const old of ['Из России»', '«Правила»', '«Интеграция', '«Подключение', '«Безопасность»']) if (body.includes(old)) wrong.push(`/${path}: the old name ${old}`);
  }
  expect(wrong).toEqual([]);
});

test('the anchors of the code are headings: the areas on /rules/, the platforms on /install/', async ({ page }) => {
  await page.goto('/install/');
  for (const id of INSTALL_ANCHORS) await expect(page.locator(`:is(#platforms, #chosen) summary h3#${id}`), `h3 #${id} on /install/`).toHaveCount(1);
  await page.goto('/rules/');
  for (const id of RULES_ANCHORS) await expect(page.locator(`h2#${id}`), `h2 #${id} on /rules/`).toHaveCount(1);
});

/** The programs INSTALL.md gives the phrase to: they read a folder. The others have an installer of their own, and the phrase is not written in their lines. */
const BY_PHRASE = ['claude-code', 'chatgpt', 'cursor', 'copilot', 'antigravity', 'windsurf', 'continue', 'cline', 'junie'];
test('/install/: every platform has its line; the phrase and the commands are the ones of the plugin and stand, each with its button, in the line of the program', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/install/#way-other');
  // No table of how each was checked: the reader is told where it works and where that is written, in the line of his program.
  await expect(page.locator('main table')).toHaveCount(0);
  for (const id of INSTALL_ANCHORS) {
    await expect(page.locator(`h3#${id}`)).toBeVisible();
    await expect(page.locator(`h3#${id}`)).toContainText(PLATFORM_LABELS[id].replace(/\u00A0/g, ' '));
  }
  // The phrase is the one of the plugin's README, whole; every line that asks for it has it, with the button.
  expect((await page.locator('#phrase').textContent())!.replace(/\s+/g, ' ')).toBe(PHRASE);
  for (const id of INSTALL_ANCHORS) {
    const line = page.locator(`.fold:has(h3#${id})`);
    // Continue.dev reads the folders of a project alone: its phrase names one instead of «глобально».
    const boxes = line.locator('.codebox', { hasText: id === 'continue' ? PHRASE.replace('глобально', 'в папку .continue/skills этого проекта') : PHRASE });
    await expect(boxes, id).toHaveCount(BY_PHRASE.includes(id) ? 1 : 0);
    if (BY_PHRASE.includes(id)) await expect(boxes.locator('.copy'), id).toHaveText('Скопировать фразу');
    if (id !== 'claude-ai') await expect(line.locator('.codebox .copy', { hasText: /Скопировать команд/ }).first(), id).toHaveCount(1);
  }
  // A program with a folder of its own gets the three lines with that folder (tests/install-facts.test.mjs).
  await expect(page.locator('.fold:has(h3#cline) .cmd').last()).toHaveText('cp -r ru-text/skills/ru-text ~/.cline/skills/ru-text');
  await expect(page.locator('.fold:has(h3#continue) .cmd').last()).toHaveText('cp -r ru-text/skills/ru-text .continue/skills/ru-text');
  // The folders come from tools/install-paths.tsv: Cursor reads ~/.cursor/skills. Its line says the new name of the program too.
  await expect(page.locator('.fold:has(h3#cursor)')).toContainText('~/.cursor/skills');
  await expect(page.locator('h3#cursor')).toHaveText('Cursor (теперь Grok Build)');
  await expect(page.locator('.fold:has(h3#claude-code)')).toContainText('claude plugin install ru-text@ru-text');
});

test('/install/: the copy button puts the commands on the clipboard', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'the clipboard permission is a Chromium one');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/install/#way-other');
  await page.locator('h3#gemini').click(); // the platform is folded: a tap opens it
  await page.locator('.fold:has(h3#gemini) .copy').click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('gemini extensions install https://github.com/talkstream/ru-text');
});

test('/changelog/: one row for every version of CHANGELOG.md; the lead says once that edits may change, the drawing has a dash for every release, the few releases that keep them are marked, no line parts the rows', async ({ page }) => {
  const versions = readFileSync(new URL('../plugin-src/CHANGELOG.md', import.meta.url), 'utf8').match(/^## \[[^\]]+\] - \d{4}-\d{2}-\d{2}/gm) ?? [];
  expect(versions.length).toBeGreaterThan(30);
  await page.goto('/changelog/');
  const latest = (/\[([^\]]+)\]/.exec(versions[0] ?? '')?.[1] ?? 'no version') as keyof typeof CHANGES;
  const rows = page.locator('section[aria-labelledby="releases"] .rows > div');
  await expect(rows).toHaveCount(versions.length);
  await expect(rows.first()).toContainText(latest);
  await expect(page.locator('main .lead')).toHaveText(/может поправить тот\sже текст иначе\.$/);
  // A dash for a release: the grey ones keep the edits, the last one alone is red, and the words under the drawing say so.
  const dashes = await page.locator('main .releases path').evaluateAll((ps) => ps.map((p) => [p.getAttribute('class') ?? 'ink', (p.getAttribute('d')!.match(/M/g) ?? []).length] as const));
  expect(dashes.reduce((n, [, m]) => n + m, 0)).toBe(versions.length);
  expect(dashes.find(([c]) => c === 'p-red')).toEqual(['p-red', 1]);
  expect(dashes.find(([c]) => c === 'p-soft')![1]).toBe(
    // The first release is ink, and so is the latest one in red, whether it keeps the edits or not.
    Object.values(CHANGES).filter((c) => !c.edits).length - 1 - (CHANGES[latest]?.edits ? 0 : 1));
  await expect(page.locator('main .releases figcaption')).toHaveText(/После серых правки прежние, после остальных могли измениться\./);
  const main = Object.values(CHANGES).filter((c) => !c.service);
  const kept = main.filter((c) => !c.edits).length - 1; // the first release has no edits before it to keep
  expect(kept).toBeLessThan(main.length / 3);
  await expect(page.getByText('Правки прежние', { exact: true })).toHaveCount(kept);
  expect(await page.locator('main').innerText()).not.toContain('Меняет правки');
  expect(await rows.evaluateAll((els) => els.filter((e) => parseFloat(getComputedStyle(e).borderBottomWidth) > 0).length)).toBe(0);
});

test('/privacy/, /terms/, /security/, /support/ carry the text of the plugin file; the papers and /security/ say where the file is', async ({ page }) => {
  await page.goto('/privacy/');
  await expect(page.locator('main')).toContainText(/У\sнавыка нет сервера, учётных\sзаписей и\sаналитики/);
  await page.goto('/terms/');
  await expect(page.locator('main')).toContainText(/У\sнавыка нет сервера, учётных записей и\sплаты/);
  await page.goto('/security/');
  await expect(page.locator('main')).toContainText('security@ru-text.org');
  await page.goto('/support/');
  await expect(page.locator('main')).toContainText('support@ru-text.org');
  for (const [path, file] of [['privacy', 'PRIVACY_POLICY.ru.md'], ['terms', 'TERMS.ru.md'], ['security', 'SECURITY.md']]) {
    await page.goto(`/${path}/`);
    await expect(page.locator(`main a[href="https://github.com/talkstream/ru-text/blob/main/${file}"]`), path).toBeVisible();
  }
  // The two papers are pages of the site in both languages: they lead to one another here, not on GitHub.
  for (const path of ['privacy', 'terms']) {
    await page.goto(`/${path}/`);
    await expect(page.locator('main a', { hasText: 'English version' })).toHaveAttribute('href', `/en/${path}/`);
  }
  await expect(page.locator('main a', { hasText: 'политике конфиденциальности' })).toHaveAttribute('href', '/privacy/');
});

test('no detector: /ai-text/ says so in plain words; what a call puts into the context stands on /install/, in the line of Claude Code', async ({ page }) => {
  await page.goto('/ai-text/');
  await expect(page.locator('section[aria-labelledby="how-to-read"]')).toContainText('не определяет, кто написал текст');
  await page.goto('/install/#claude-code');
  await expect(page.locator('.fold:has(h3#claude-code)')).toContainText(/около 3\s500, а\sвместе со\sвсеми справочниками от\s85\s000 до\s100\s000\./);
  await expect(page.locator('.fold:has(h3#claude-code)')).toContainText(/полную проверку ведёт отдельный подагент/);
});

test('/rules/: the table of typography shows every rule of the skill, the wrong form and the right one', async ({ page }) => {
  await page.goto('/rules/');
  const rows = page.locator('section:has(h2#typography) tbody tr');
  await expect(rows).toHaveCount(Object.keys(NAMES).length);
  await expect(rows.nth(3).locator('td')).toHaveText(['10-15 дней', '10–15 дней']);
  // The number the AI names stands before the name of its rule, the numbers go up, and each row can be led to; the lead says to look here.
  const numbers = await rows.locator('.tbl__rule > :first-child').allInnerTexts();
  expect(numbers).toEqual(['R1', 'R4', 'R13, R16', 'R21', 'R30', 'R37', 'R45', 'R53', 'R54', 'R55', 'R68', 'R73', 'R85']);
  await expect(rows.nth(3)).toHaveAttribute('id', 'r21');
  await expect(rows.nth(3).locator('th')).toHaveText(/^R21 Диапазон/);
  await expect(page.locator('main .lead').first()).toContainText(/Номер правила он назовёт по\sпросьбе или в\sполной проверке\. Правила с\sномерами на\sR\s— в\sтаблице типографики, на\sAD\s— на\sстранице «Признаки ИИ-текста»/);
  await expect(page.locator('main section').first()).toContainText(`Пересчитать: ${COUNT}`);
  await expect(page.locator('main .lead').first().locator('a')).toHaveAttribute('href', '/ai-text/');
  // On a phone a rule stands over its two forms and has the whole width: two lines at the most.
  await page.setViewportSize({ width: 390, height: 844 });
  for (const name of await rows.locator('th').all()) {
    const [height, line] = await name.evaluate((el) => [el.getBoundingClientRect().height, parseFloat(getComputedStyle(el).lineHeight)]);
    expect(height / line, await name.innerText()).toBeLessThan(2.1);
  }
});

test('/rules/: the sources open in a line, each with its author and an arrow; that nobody of them approved the skill is said in sight', async ({ page }) => {
  await page.goto('/rules/');
  const section = page.locator('section[aria-labelledby="sources"]');
  await expect(section).toContainText(/этот навык не\sодобряли и\sне\sрецензировали/);
  const fold = section.locator('.fold');
  await expect(fold.locator('.go').first()).toBeHidden();
  await fold.locator('summary').click();
  const text = (await fold.innerText()).replace(/\s+/g, ' ');
  for (const s of SOURCES.flatMap((g) => g.items)) expect(text).toContain(s[0].replace(/\s+/g, ' '));
  await expect(fold.locator('.go')).toHaveCount(SOURCES.flatMap((g) => g.items).filter((s) => s[1]).length + 1);
});

test('/rules/: a pair «Было — стало» with its rule in every area but typography; the signs of AI are not told twice', async ({ page }) => {
  await page.goto('/rules/');
  for (const id of RULES_ANCHORS.filter((a) => a !== 'sources' && a !== 'typography')) {
    await expect(page.locator(`section:has(h2#${id}) .stack > .pair dt`), id).toHaveText(['Было', 'Стало', 'Правило']);
  }
  await expect(page.locator('[id^="ad-"]')).toHaveCount(0);
  await expect(page.locator('.contents a')).toHaveCount(RULES_ANCHORS.length - 1);
});

test('/rules/ and /ai-text/: the contents read down one column and then down the next, in the order of the page; on /rules/ one column, each name with its bar', async ({ page }) => {
  for (const path of ['rules', 'ai-text']) for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/${path}/`);
    const parts = await page.locator('.contents a').evaluateAll((as) => as.map((a) => { const r = a.getBoundingClientRect(); return { id: (a as HTMLAnchorElement).hash.slice(1), x: Math.round(r.left), y: Math.round(r.top) }; }));
    const heads = await page.locator('main h2').evaluateAll((hs) => hs.map((h) => h.id));
    expect(parts.map((p) => p.id)).toEqual(heads.filter((h) => parts.some((p) => p.id === h)));
    const read = [...parts].sort((a, b) => a.x - b.x || a.y - b.y).map((p) => p.id);
    expect(read, `/${path}/ at ${width}`).toEqual(parts.map((p) => p.id));
    expect(new Set(parts.map((p) => p.x)).size, `/${path}/ at ${width}`).toBe(width === 390 || path === 'rules' ? 1 : 2);
    if (path !== 'rules') continue;
    // The bars start on one line and keep to their names; the longest is the red one.
    const bars = await page.locator('.contents--shares .pic path').evaluateAll((ps) => ps.map((p) => { const r = p.getBoundingClientRect(); const a = p.closest('li')!.querySelector('a')!.getBoundingClientRect(); return { x: Math.round(r.left), long: r.width, red: p.matches('.p-red'), apart: r.left - a.right, off: Math.abs(r.top + r.height / 2 - a.top - a.height / 2) }; }));
    expect(bars).toHaveLength(parts.length);
    expect(new Set(bars.map((b) => b.x)).size).toBe(1);
    expect(bars.filter((b) => b.red).map((b) => b.long)).toEqual([Math.max(...bars.map((b) => b.long))]);
    for (const b of bars) { expect(b.apart).toBeGreaterThan(8); expect(b.off).toBeLessThan(2); }
  }
});

// One wave, one meaning: what the rules ask to mend. On the signs it stands under the sign itself.
test('the wave means one thing on every page: the words of «Было» the rules ask to mend, told to a screen reader too', async ({ page }) => {
  for (const [path, pairs] of [['rules', 6], ['ai-text', 17], ['how', 1]] as const) {
    await page.goto(`/${path}/`);
    const got = await page.locator('main .pair').evaluateAll((ps) => ps.map((p) => [...p.querySelectorAll('mark')].map((m) => [m.closest('div')!.querySelector('dt')!.textContent, getComputedStyle(m).textDecorationStyle].join(' '))));
    expect(got, path).toHaveLength(pairs);
    for (const marks of got) { expect(marks.length, path).toBeGreaterThan(0); expect(new Set(marks), path).toEqual(new Set(['Было wavy'])); }
  }
  await page.goto('/ai-text/');
  await expect(page.locator('main mark .vh')).toHaveCount(19); // seventeen signs, and the fence of dashes has three
  await expect(page.locator('main mark .vh').first()).toHaveText('признак: ');
});

test('/ai-text/: the seventeen tells on the first screen by name; each with what was, what became of it, when it is no tell and how the skill calls it', async ({ page }) => {
  for (const [width, height] of [[1440, 900], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/ai-text/');
    await page.evaluate(() => document.fonts.ready);
    const list = page.locator('.contents');
    const seen = (await list.innerText()).replace(/\s/g, ' ').toLowerCase();
    for (const name of await page.locator('main ul.rows > li h3').allInnerTexts()) expect(seen, String(width)).toContain(name.replace(/\s/g, ' ').toLowerCase());
    const box = (await list.boundingBox())!;
    expect(box.y + box.height, String(width)).toBeLessThanOrEqual(height);
  }
  const items = page.locator('main ul.rows > li');
  await expect(items).toHaveCount(17);
  const heads = await items.evaluateAll((lis) => lis.map((li) => [...li.querySelectorAll('dt')].map((d) => (d.textContent ?? '').replace(/\s/g, ' '))));
  expect(heads).toEqual(Array.from({ length: 17 }, () => ['Было', 'Стало', 'Не признак']));
  for (const li of await items.all()) {
    const id = (await li.getAttribute('id'))!;
    await expect(li.locator('.label'), id).toContainText(new RegExp(`В\\sответе ИИ: «.+», ${id.toUpperCase()}\\.`));
    for (const dd of await li.locator('dd').allInnerTexts()) expect(dd.trim().length, id).toBeGreaterThan(3);
  }
  // The first tell is a density: it shows three dashes.
  expect((await page.locator('#ad-1 dd').first().innerText()).split('—').length).toBe(4);
  await expect(page.locator('main')).toContainText('Ни один признак не доказывает, что текст писала машина.');
  await expect(page.locator('main')).toContainText('не обещает, что после правки текст пройдёт проверку детектором');
  await expect(page.locator('section[aria-labelledby="source"]')).toContainText('Для любых: список описывает приёмы в самом тексте, а не манеру ChatGPT или Claude.');
  await expect(page.locator('main > :last-child h2')).toHaveText(/^Попробуйте на\sсвоём тексте$/);
});

test('/ai-text/ is linked from the footer and /rules/, and not from the header', async ({ page }) => {
  await page.goto('/rules/');
  await expect(page.locator('main a[href="/ai-text/"]')).toHaveCount(2); // in the lead for whoever has a number, and at its theme
  await expect(page.locator('.site-footer a[href="/ai-text/"]')).toHaveCount(1);
  await expect(page.locator('.site-header a[href="/ai-text/"]')).toHaveCount(0);
});

test('/russia/: a row for every platform with its mark, answer, official pages and day; marked rows first; the mark of a page that waits', async ({ page }) => {
  await page.goto('/russia/');
  const main = page.locator('main');
  await expect(main.locator('.lead').first()).toHaveText(LEAD);
  expect(await main.locator('.lead').first().innerText()).not.toMatch(/не\s+даём|закро|заблок|удал|отключ|потеря|пропад/i);
  await expect(main).toContainText('на деле доступ может отличаться, поэтому перед оплатой загляните на страницу сервиса');
  await expect(main).toContainText('Доступа ru-text не даёт и не подсказывает, как его получить');
  await expect(main.locator('.pending')).toHaveText([...(RUSSIA_APPROVED ? [] : ['страница ждёт утверждения']), ...(CHAT_RULES.checkedOn ? [] : ['черновик, на моделях не проверен'])]);
  expect(await main.locator('h2').evaluateAll((hs) => hs.map((h) => h.id))).toEqual(['have', 'local', 'platforms', 'h-end']);
  // The three answers of the first screen: every service with a mark is named under it, and ChatGPT with Claude between them.
  const answers = main.locator('.answers > li');
  await expect(answers).toHaveCount(3);
  await expect(answers.locator('.mk')).toHaveText([MARKS.works, MARKS['no-ban']]);
  // The first screen says what to do; what the services write about
  // countries is told in the section the way leads to, before the tables, with a way to their lines.
  // The answer in full is the very next block, under the same words, so no way leads to it.
  await expect(answers.nth(1)).toContainText(/ChatGPT или\sClaude уже\sесть\?/);
  await expect(answers.nth(1).locator('a')).toHaveCount(0);
  await expect(main.locator('h2').first()).toHaveText(/^Если ChatGPT или Claude уже\sесть$/);
  expect(await main.locator('section').first().innerText()).not.toMatch(/закро|заблок|запрещ|риск|нет в\s+списк/i);
  expect((await main.locator('h2, h3, dt').allInnerTexts()).join(' · ')).not.toMatch(/закро|заблок|риск/i);
  const have = main.locator('section[aria-labelledby="have"]');
  await expect(have).toContainText(/России нет ни\sв\sсписке стран у\sChatGPT, ни\sв\sсписке стран у\sClaude\./);
  // Both lists are the official pages of the rows below: a doubtful reader opens the source and not another place of this page.
  const lists = PLATFORMS.filter((r) => r.covers.includes('chatgpt') || r.covers.includes('claude-ai')).map((r) => r.pages[0].url);
  expect(await have.locator('a', { hasText: /списке стран/ }).evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(lists);
  await expect(have.locator('dt')).toHaveText([/Подключать\sли правила\?/, /Как оставить правила у\sсебя/]);
  await expect(have).toContainText(/открывается не\sу\sвсех: это зависит от\sтарифа и\sрегиона/);
  await expect(have.locator('a[href$="/install/"]')).toHaveCount(1);
  await expect(have.locator('a[href$="/install/#way-chat"]')).toHaveCount(1);
  await expect(main.locator('section[aria-labelledby="local"]')).toContainText(/нужна подписка «Алиса\sПлюс»/);
  await expect(main.locator('tr#chatgpt th')).toContainText('ChatGPT');
  await expect(main.locator('tr#chatgpt + tr th')).toContainText('Claude');
  for (const [i, list, mark] of [[0, LOCAL, 'works'], [2, PLATFORMS, 'no-ban']] as const) for (const r of list.filter((x) => x.mark === mark)) await expect(answers.nth(i)).toContainText(r.name.replace(/ \(.*\)$/, ''));
  await expect(main.locator('.legend').filter({ has: page.locator('.mk') })).toContainText([LEGENDS.works, LEGENDS['no-ban']]);
  const rows = [...LOCAL, ...PLATFORMS];
  await expect(main.locator('tbody tr')).toHaveCount(rows.length);
  for (const [i, r] of rows.entries()) {
    const tr = main.locator('tbody tr').nth(i);
    await expect(tr.locator('th')).toContainText(r.name);
    await expect(tr.locator('th .mk')).toHaveText(r.mark ? [MARKS[r.mark]] : []);
    await expect(tr.locator('td').first()).toContainText(r.says);
    expect(await tr.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(r.pages.map((p) => p.url));
  }
  // One line with the day above each table, none in the rows.
  await expect(main.locator('tbody time')).toHaveCount(0);
  await expect(main.locator('.legend time')).toHaveCount(2);
  for (const [i, table] of [LOCAL, PLATFORMS].entries()) await expect(main.locator('.legend time').nth(i)).toHaveAttribute('datetime', table[0].on);
  // No marks of the services: the only pictures are the arrows of the links.
  await expect(main.locator('img, svg:not(.icon--out, .icon--on, .icon--down)')).toHaveCount(0);
  await expect(main.locator(':scope > :last-child a.btn--primary')).toHaveAttribute('href', '/install/');
});

const OK = { light: colour('light', 'ok'), dark: colour('dark', 'ok') } as const;
for (const scheme of ['light', 'dark'] as const) {
  test(`/russia/ marks in the ${scheme} theme: words seen, contrast 4.5 and more, the green only on marks, no red in the tables`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/russia/');
    const ratios = await page.locator('.mk').evaluateAll((els) => els.map((el) => {
      const lum = (c: string) => c.match(/\d+/g)!.slice(0, 3).map(Number).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
        .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
      let at: Element | null = el;
      while (at && getComputedStyle(at).backgroundColor === 'rgba(0, 0, 0, 0)') at = at.parentElement;
      const [hi, lo] = [lum(getComputedStyle(el).color), lum(getComputedStyle(at ?? document.documentElement).backgroundColor)].sort((a, b) => b - a);
      return (hi + 0.05) / (lo + 0.05);
    }));
    expect(ratios.length).toBe([...LOCAL, ...PLATFORMS].filter((r) => r.mark).length + 4);
    for (const r of ratios) expect(r).toBeGreaterThanOrEqual(4.5);
    for (const mk of await page.locator('.mk').all()) await expect(mk).toBeVisible();
    const green = await accentCensus(page, OK[scheme]);
    expect(green.length).toBeGreaterThan(0);
    expect(green.filter((h) => !/^span\.mk\.mk--(works|no-ban)(::before)? /.test(h))).toEqual([]);
    expect((await accentCensus(page, ACCENT[scheme])).filter((h) => /^(table|thead|tbody|tr|th|td|span\.mk|p\.legend)\b/.test(h))).toEqual([]);
  });
}

for (const [width, height] of [[390, 844], [1440, 900]]) {
  test(`/russia/ the three answers are on the first screen at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/russia/');
    await page.evaluate(() => document.fonts.ready);
    const bottoms = await page.locator('.answers > li').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().bottom));
    expect(bottoms).toHaveLength(3);
    for (const b of bottoms) expect(b).toBeLessThanOrEqual(height);
  });
}

for (const width of [320, 360, 375, 390]) {
  test(`/russia/ the words of a mark stay on one line at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/russia/');
    await page.evaluate(() => document.fonts.ready);
    const lines = await page.locator('.mk').evaluateAll((els) => els.map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
    }));
    expect(lines.length).toBeGreaterThan(2);
    expect(lines.filter((n) => n !== 1)).toEqual([]);
  });
}

test('/russia/ is linked from the footer, from /install/ and, once, from the menu of the header', async ({ page }) => {
  await page.goto('/install/');
  // In the help for whom the card of ChatGPT did not open.
  await expect(page.locator('#way-chatgpt details a[href="/russia/"]')).toHaveCount(1);
  await expect(page.locator('main a[href="/russia/"]')).toHaveCount(1);
  await expect(page.locator('.site-footer a[href="/russia/"]')).toHaveCount(1);
  await expect(page.locator('.nav-menu__list a[href="/russia/"]')).toHaveCount(1);
  await expect(page.locator('.site-header a[href="/russia/"]')).toHaveCount(1);
});

// Plan, step 4.4: a doubtful reader gets a straight answer before the machinery, and nothing is promised that the measurement did not show.
test('/how/: what to ask and what comes back stand on the first screen, the machinery is folded; the page promises no better result', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/how/');
  await page.evaluate(() => document.fonts.ready);
  expect(await page.locator('main h2').evaluateAll((hs) => hs.map((h) => h.id))).toEqual(['ask', 'edit', 'modes', 'decide', 'questions', 'check', 'h-end']);
  const asks = page.locator('section[aria-labelledby="ask"] dt');
  await expect(asks).toHaveText([/Вычитай этот текст/, /Прогони ru-text по\sэтому письму/, /Оцени текст от\s0 до\s10/]);
  const last = (await page.locator('section[aria-labelledby="ask"] dd').last().boundingBox())!;
  expect(last.y + last.height).toBeLessThanOrEqual(900);
  const ids = await page.locator('section[aria-labelledby="questions"] dt').evaluateAll((ds) => ds.map((d) => d.id));
  expect(ids).toEqual(['chatgpt', 'typos', 'limits', 'voice', 'dashes', 'nbsp', 'word', 'score']);
  for (const id of ids) expect((await page.locator(`dt#${id} + dd`).innerText()).length, id).toBeGreaterThan(40);
  // The answer about ChatGPT says what is different and gives no number; the number stands under «Насколько точен ru-text».
  await expect(page.locator('dt#chatgpt + dd')).toContainText('у каждой правки названо правило');
  expect(await page.locator('dt#chatgpt + dd').innerText()).not.toMatch(/\d/);
  await expect(page.locator('dt#voice + dd')).toContainText('Живее текст от правил не станет');
  expect(await page.locator('main').innerText()).not.toMatch(/навык помогает|находит больше|пишет лучше/i);
  // The final measurement of 25.12.2026: nowhere does the site say that more mistakes are found or fixed with the skill than without it.
  expect((await page.locator('section[aria-labelledby="check"]').textContent())!.replace(/\s+/g, ' ')).not.toMatch(/\b278\b|280 из 280/);
});

// The recorded answers as plain words: the marks of Markdown are gone, the words, their order and their signs are all there.
const plain = (md: string) => md.replace(/^\|[-| ]+\|$/gm, '').replace(/^> ?/gm, '').replace(/^- /gm, '').replace(/\*\*/g, '').replace(/ ?\| ?/g, ' ').replace(/\s+/g, ' ').trim();
for (const [path, says] of [['/how/', { name: /^Ответ целиком, с\sнавыком и\sбез\sнего$/, heads: ['Письмо', 'С навыком ru-text 3.0.0: 13 секунд', 'Без навыка: 5 секунд'], own: /27\sдекабря\s2026/ }], ['/en/how/', { name: 'The whole answer, with the skill and without it', heads: ['The letter', 'With ru-text 3.0.0: 13 seconds', 'Without the skill: 5 seconds'], own: /27\sDecember\s2026/ }]] as const) {
  test(`${path}: the whole answer opens under the edit: the letter, the answer with the skill and the one without it, word for word, with the model, the day and the seconds`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    const fold = page.locator('.fold:has(h3#answer)');
    await expect(fold.locator('h3')).toHaveText(says.name);
    await expect(fold.locator('table')).toBeHidden();
    await fold.locator('summary').click();
    const words = async (s: string) => (await fold.locator(s).innerText()).replace(/\s+/g, ' ').trim();
    expect(await words('.answer >> nth=0')).toBe(plain(ANSWER.text));
    expect(await words('#answer-with')).toBe(plain(ANSWER.with));
    expect(await words('#answer-without')).toBe(plain(ANSWER.without));
    await expect(fold.locator('#answer-with tbody tr')).toHaveCount(8);
    expect((await fold.locator('h4').allInnerTexts()).map((t) => t.replace(/\s+/g, ' '))).toEqual(says.heads);
    const own = fold.locator('.fold__body > p');
    await expect(own).toHaveCount(1);
    await expect(own).toContainText(ANSWER.model);
    await expect(own).toContainText(says.own);
    await expect(own.locator('a')).toHaveAttribute('href', /\/tools\/golden\/05-business-letter$/);
    // A reader sees both; the page does not tell him which is better.
    expect(await own.innerText()).not.toMatch(/лучше|точнее|полнее|better|more accurate/i);
    // The signature stands under the closing words.
    const [bye, name] = await fold.locator('.answer >> nth=0').evaluate((e) => { const t = e.querySelector('p:last-child')!.firstChild!; const at = (from: number) => { const r = document.createRange(); r.setStart(t, from); r.setEnd(t, from + 1); return r.getBoundingClientRect().top; }; return [at(0), at(t.textContent!.length - 1)]; });
    expect(name).toBeGreaterThan(bye);
  });
}

test('/how/: where it errs is said, in a line that opens; both skills of the second and the third request are named', async ({ page }) => {
  await page.goto('/how/');
  const fold = page.locator('.fold:has(h3#not-passed)');
  await fold.locator('summary').click();
  await expect(fold.locator('h3')).toHaveText(/^Где он\sошибается$/);
  await expect(fold.locator('li')).toHaveCount(4);
  // What is harmful is said, and what to do with it; the one false remark of the clean texts is shown.
  await expect(fold).toContainText(/Вредное\s— это правка, которая портит верный текст/);
  await expect(fold).toContainText(/вместо «мы так\sже обсудили сроки» предложено «мы\sтакже обсудили сроки»/);
  await expect(fold).toContainText('пропустил 3 ошибки из 4');
  await expect(fold).toContainText('30 лишних замечаний против 14 без правил, вредных — 10 против 2');
  await expect(page.locator('section[aria-labelledby="ask"]')).toContainText('Если ИИ не узнаёт второй и третий запрос, попросите поставить ещё ru-check (проверку) и ru-score (оценку).');
  await expect(page.locator('section[aria-labelledby="modes"]')).toContainText('в других агентах — файл правил или настройки');
});

test('/security/: where the text goes stands first, then what is allowed, with the caution about foreign texts; then how to report; the tools are folded', async ({ page }) => {
  await page.goto('/security/');
  await expect(page.locator('main h2')).toHaveText(['Куда уходит ваш текст', 'Что разрешено на\u00A0вашем компьютере', 'Как сообщить об\u00A0уязвимости', 'Попробуйте на\u00A0своём тексте']);
  await expect(page.locator('main .lead').first()).toContainText('правила его автору ru-text не отправляют');
  // The caution about foreign texts is no permission: it stands under the two.
  const machine = page.locator('section[aria-labelledby="machine"] .stack').first();
  await expect(machine.locator('> .rows dt')).toHaveText(['Читать', 'Менять ваш файл']);
  await expect(machine.locator('> p')).toContainText('могут быть спрятаны указания для ИИ');
  await expect(page.locator('section[aria-labelledby="report"]')).toContainText('security@ru-text.org');
  const runs = page.locator('.fold:has(h3#runs)');
  await expect(runs.locator('.rows')).toBeHidden();
  await runs.locator('summary').click();
  await expect(runs.locator('.rows')).toContainText('allowed-tools');
  await expect(page.locator('main table')).toHaveCount(0); // a name with one text is a list
});

test('404 and the paused cabinet speak to a person and lead on; neither is a draft', async ({ page }) => {
  await page.goto('/404.html');
  await expect(page.locator('h1')).toHaveText('Такой страницы нет');
  // One page answers for every wrong address of the site, so an English reader is met there too, under the Russian part, and led to English pages.
  await expect(page.locator('main a')).toHaveText([/Главная/, /Подключить ru-text/, /Как это работает/, /Поддержка/, /Home/, /Install ru-text/, /How it works/, /Support/]);
  await expect(page.locator('main [lang="en"] h2')).toHaveText('There is no such page');
  expect(await page.locator('main [lang="en"] a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(['/en/', '/en/install/', '/en/how/', '/en/support/']);
  await page.goto('/dashboard/');
  await expect(page.locator('h1')).toHaveText('Платный сервис ru-text приостановлен');
  await expect(page.locator('main a[href="mailto:support@ru-text.org"]')).toBeVisible();
  // The one action of the cabinet looks as the action of any page.
  await expect(page.locator('main a.btn--primary')).toHaveText('Подключить ru-text');
  await expect(page.locator('main a:not([href^="mailto:"])')).toHaveCount(1);
});

test('/support/: the mail stands first, and the page says once that GitHub is open to all', async ({ page }) => {
  await page.goto('/support/');
  await expect(page.locator('main a').first()).toHaveAttribute('href', 'mailto:support@ru-text.org');
  expect((await page.locator('main').innerText()).match(/видны всем/g)).toHaveLength(1);
  await expect(page.locator('main')).toContainText(/Компаниям отвечаю за\s2\sрабочих дня/);
});

// Table cells: a word is broken between lines only at a hyphen of its own, never inside a syllable. The measure is the one of
// the panel 4.3f: every word of every visible cell, by the rectangles of its range; a word on more than one line is a break.
for (const width of [320, 360, 375, 390]) {
  test(`no word of a table cell and no address of mail is broken across lines at ${width} on /install/, /how/, /changelog/, /support/, /security/, /privacy/, /russia/`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of ['install', 'how', 'new', 'changelog', 'support', 'security', 'privacy', 'russia']) {
      await page.goto(`/${slug}/`);
      await unfold(page);
      await page.evaluate(() => document.fonts.ready);
      const broken = await page.evaluate(() => {
        const out: string[] = [];
        const lines = (text: Text, from: number, to: number) => {
          const rg = document.createRange();
          rg.setStart(text, from);
          rg.setEnd(text, to);
          return new Set([...rg.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size;
        };
        document.querySelectorAll('.tbl th, .tbl td, .prose th, .prose td').forEach((cell) => {
          if (!(cell as HTMLElement).offsetParent) return;
          const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const text = n as Text;
            const re = /[^\s\u00A0-]+/g;
            for (let m = re.exec(text.data); m; m = re.exec(text.data)) if (lines(text, m.index, m.index + m[0].length) > 1) out.push(m[0]);
          }
        });
        document.querySelectorAll('main a[href^="mailto:"]').forEach((a) => {
          // The words only: the arrow after an address in a cell is a drawing of its own height.
          const texts = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
          const tops = new Set<number>();
          for (let n = texts.nextNode(); n; n = texts.nextNode()) {
            const rg = document.createRange();
            rg.selectNodeContents(n);
            for (const x of rg.getClientRects()) if (x.width > 0) tops.add(Math.round(x.top));
          }
          if (tops.size > 1) out.push(a.textContent ?? '');
        });
        return out;
      });
      expect(broken, `/${slug}/ words broken at ${width}`).toEqual([]);
    }
  });
}

// The name of the skill has a hyphen and is never left at the end of a line apart from its tail. The phone widths are swept
// densely: a break that shows at 428–468 or 520–562 (re-check of round 2) passed a test that looked at 390 only.
for (const width of [320, 344, 360, 375, 390, 400, 414, 428, 440, 456, 470, 500, 520, 540, 562, 600, 768, 1024, 1440]) {
  test(`no «ru-text» in the text of an inner page is broken across lines at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of RU) {
      await page.goto(`/${slug}/`);
      await unfold(page);
      await page.evaluate(() => document.fonts.ready);
      const broken = await page.evaluate(() => {
        const out: string[] = [];
        const walker = document.createTreeWalker(document.querySelector('main') as HTMLElement, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const text = n as Text;
          for (let i = text.data.indexOf('ru-text'); i >= 0; i = text.data.indexOf('ru-text', i + 1)) {
            const rg = document.createRange();
            rg.setStart(text, i);
            rg.setEnd(text, i + 7);
            const rects = [...rg.getClientRects()].filter((x) => x.width > 0).length;
            if (rects > 1) out.push(text.data.slice(Math.max(0, i - 20), i + 27));
          }
        }
        return out;
      });
      expect(broken, `/${slug}/ «ru-text» broken at ${width}`).toEqual([]);
    }
  });
}

for (const width of [390, 1440]) {
  test(`the h1 of every inner page is larger than its first h2, at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of ['install', 'how', 'rules', 'ai-text', 'russia', 'about', 'roadmap', 'new', 'changelog', 'privacy', 'terms']) {
      await page.goto(`/${slug}/`);
      const [h1, h2] = await page.evaluate(() => {
        const size = (e: Element | null) => (e ? parseFloat(getComputedStyle(e).fontSize) : 0);
        return [size(document.querySelector('main h1')), size(document.querySelector('main h2'))];
      });
      expect(h2, `/${slug}/ has an h2`).toBeGreaterThan(0);
      expect(h1, `/${slug}/ h1 ${h1}px against h2 ${h2}px`).toBeGreaterThan(h2);
    }
  });
}

test('/install/: the nine platforms step 1 does not name follow the order of the table, then the four it does', async ({ page }) => {
  await page.goto('/install/');
  const ids = await page.locator(':is(#platforms, #chosen) h3[id]').evaluateAll((hs) => hs.map((h) => h.id));
  const above = ['claude-code', 'claude-ai', 'chatgpt', 'cursor'];
  expect(ids).toEqual([...INSTALL_ANCHORS.filter((id) => !above.includes(id)), 'another-chat', ...above]);
  // Nineteen regions drowned the ones that matter to a screen reader: a line that opens is none.
  expect(await page.locator('main section, main nav, main [role="region"]').count()).toBeLessThanOrEqual(2);
});

test('the head of every page: canonical and hreflang pairs, a description, Open Graph with an image that exists, no noindex on an indexable page', async ({ page, request }) => {
  const paths = ['/', '/en/', ...EN_ALL.flatMap((s) => [`/${s}/`, `/en/${s}/`])];
  for (const path of paths) {
    await page.goto(path);
    const canon = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canon, path).toBe(`https://ru-text.org${path}`);
    await expect(page.locator('meta[name="robots"]'), path).toHaveCount(0);
    expect((await page.locator('meta[name="description"]').getAttribute('content'))?.length ?? 0, path).toBeGreaterThan(60);
    const alt = await page.locator('link[rel="alternate"]').evaluateAll((ls) => ls.map((l) => `${l.getAttribute('hreflang')} ${l.getAttribute('href')}`));
    expect(alt.some((a) => a.startsWith('x-default ')), path).toBe(true);
    expect(alt.length, path).toBe(3);
    const img = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(img, path).toMatch(/^https:\/\/ru-text\.org\/og\/.+\.png$/);
    expect((await request.get(new URL(img!).pathname)).status(), path).toBe(200);
    await expect(page.locator('meta[property="og:image:alt"]'), path).toHaveAttribute('content', /.+/);
    await expect(page.locator('link[rel="icon"][sizes="48x48"]'), path).toHaveCount(1);
    await expect(page.locator('link[rel="apple-touch-icon"][sizes="180x180"]'), path).toHaveCount(1);
  }
});

test('the English pages have their own English title and description', async ({ page }) => {
  for (const s of RU) {
    await page.goto(`/en/${s}/`);
    expect(await page.title(), s).toMatch(/^[\x20-\x7E—]+$/);
    expect(await page.title(), s).not.toBe(await page.locator('h1').innerText());
    expect((await page.locator('meta[name="description"]').getAttribute('content')) ?? '', s).toMatch(/^[\x20-\x7E’—]+$/);
    await expect(page.locator('html'), s).toHaveAttribute('lang', 'en');
  }
});

test('the paused /dashboard/ stays out of the index in both languages and out of sitemap.xml', async ({ page, request }) => {
  for (const path of ['/dashboard/', '/en/dashboard/', '/404.html']) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]'), path).toHaveAttribute('content', 'noindex');
    await expect(page.locator('link[rel="canonical"]'), path).toHaveCount(0);
  }
  const xml = await (await request.get('/sitemap.xml')).text();
  expect(xml).not.toContain('dashboard');
  expect(xml).not.toContain('404');
});

test('robots.txt, sitemap.xml and llms.txt are served, with the absolute addresses of the real site', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Sitemap: https://ru-text.org/sitemap.xml');
  expect(robots).not.toMatch(/^Disallow:/m);
  const xml = await (await request.get('/sitemap.xml')).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs).toContain('https://ru-text.org/install/');
  expect(locs).toContain('https://ru-text.org/en/install/');
  expect(locs).toContain('https://ru-text.org/b2b/');
  expect(new Set(locs).size).toBe(locs.length);
  expect(locs.length).toBe(2 * (RU.length + 1) + 2);
  // The day of the policy is the one its file states.
  const policy = readFileSync(join(process.env.PLUGIN_DIR ?? new URL('../plugin-src', import.meta.url).pathname, 'PRIVACY_POLICY.ru.md'), 'utf8');
  expect(/<loc>https:\/\/ru-text\.org\/privacy\/<\/loc>\s*<lastmod>([\d-]+)<\/lastmod>/.exec(xml)?.[1]).toBe(updatedDate(policy));
  const llms = await (await request.get('/llms.txt')).text();
  expect(llms.startsWith('# ru-text\n')).toBe(true);
  expect(llms).toContain('(https://ru-text.org/en/install/)');
  expect(llms).toContain('(https://ru-text.org/en/connect/)');
  expect(llms).toContain('Установи навык https://github.com/talkstream/ru-text глобально');
});
