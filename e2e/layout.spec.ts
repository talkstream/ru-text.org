// The layout rules of plan step 4.8, each measured on the built pages: commands seen whole, lines of 68 characters, one axis for
// tables, spacing from the ladder 8/24/48/96 and the one step of 144, platforms that fold, the way to the installation at the end of the pages that explain,
// and the words «плагин», «репозиторий», «скрипт» explained where they first stand.
import { test, expect, type Page } from '@playwright/test';
import { INSTALL_ANCHORS } from '../src/lib/anchors';

const RU = ['', 'install/', 'how/', 'rules/', 'ai-text/', 'russia/', 'about/', 'roadmap/', 'changelog/', 'privacy/', 'terms/', 'security/', 'support/', 'b2b/'];
/** Both versions of the site: the laws of a page do not know its language. */
const BOTH = [...RU, ...RU.map((p) => `en/${p}`)];
const open = async (page: Page, path: string) => {
  await page.goto(`/${path}`);
  await page.evaluate(() => {
    document.querySelectorAll<HTMLDetailsElement>('main details').forEach((d) => { d.open = true; });
    document.querySelectorAll<HTMLElement>('[data-for]').forEach((p) => { p.hidden = false; });
    return document.fonts.ready;
  });
};

for (const width of [320, 344, 360, 390]) {
  test(`every command of every page is seen whole at ${width}: nothing scrolls, nothing sticks out`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    let seen = 0;
    for (const path of BOTH) {
      await open(page, path);
      const boxes = await page.locator('.codebox__text').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => {
        // The right edge of the last letter: a space at the end of a line hangs outside and shows nothing.
        let right = 0;
        const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
          for (const m of n.data.matchAll(/\S+/g)) {
            const range = document.createRange();
            range.setStart(n, m.index);
            range.setEnd(n, m.index + m[0].length);
            right = Math.max(right, ...[...range.getClientRects()].map((r) => r.right));
          }
        }
        return { text: (e.textContent ?? '').slice(0, 40), cut: e.scrollWidth - e.clientWidth, out: right - e.getBoundingClientRect().right };
      }));
      seen += boxes.length;
      expect(boxes.filter((b) => b.cut > 0 || b.out > 0.5), path).toEqual([]);
    }
    expect(seen).toBeGreaterThan(20);
  });
}

// One measure on every page: the two exceptions, /b2b/ and the opening lines of the home page, ended on 25.12.2026.
for (const width of [768, 1120, 1440]) {
  test(`no line of text is longer than 68 characters at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of BOTH) {
      await open(page, path);
      const long = await page.evaluate(() => {
        const out: string[] = [];
        document.querySelectorAll('main p, main li, main dd, main dt, main td').forEach((e) => {
          if (!e.getClientRects().length || e.closest('pre') || e.querySelector('p, li, table')) return;
          const lines = new Map<number, string>();
          const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
            if (n.parentElement?.closest('.vh')) continue; // said to a screen reader, not shown
            for (let i = 0; i < n.data.length; i++) {
              const r = document.createRange();
              r.setStart(n, i);
              r.setEnd(n, i + 1);
              const box = r.getClientRects()[0];
              if (!box?.width) continue;
              const line = Math.round(box.bottom / 8); // code sits a pixel or two off the line of the text around it
              lines.set(line, (lines.get(line) ?? '') + n.data[i]);
            }
          }
          // A Thai vowel or tone sign stands over its letter and takes no room of its own.
          const long = (l: string) => l.trim().replace(/\p{M}/gu, '').length;
          for (const l of lines.values()) if (long(l) > 68) out.push(`${long(l)}: ${l.trim()}`);
        });
        return out;
      });
      expect(long, `/${path}`).toEqual([]);
    }
  });
}

// One second axis for the whole site (grid law, item 12): from 1120 the fifth column of twelve, from 601 the fourth of eight. The words of a section whose
// heading steps aside, the second half of a line that opens, the text of a list with names and the second column of a table all stand on it, and a
// table goes to the edge of the grid. Beside a heading the table has eight columns: its left edge is on the axis, its own second one on a column too.
// The two tables of the roadmap divide the twelve columns evenly (roadmap.spec.ts); the words of a button and equal columns have places of their own.
for (const width of [601, 768, 1024, 1120, 1440]) {
  test(`the second axis is one on every page at ${width}: tables, lines that open, lists and quiet sections; a table goes to the edge of the grid`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const seen = { tables: 0, lines: 0, lists: 0, quiet: 0 };
    const off: string[] = [];
    for (const path of BOTH) {
      await open(page, path);
      const got = await page.evaluate(() => {
        const c = document.querySelector('main .container')!.getBoundingClientRect();
        const cols = innerWidth >= 1120 ? 12 : 8;
        const step = (c.width + 24) / cols;
        const axis = c.left + (cols === 12 ? 4 : 3) * step;
        const shown = (e: Element) => e.getClientRects().length > 0;
        const left = (e: Element) => e.getBoundingClientRect().left;
        const out: { kind: 'tables' | 'lines' | 'lists' | 'quiet'; by: number; what: string }[] = [];
        for (const t of [...document.querySelectorAll('main .tbl')].filter((e) => shown(e) && !e.matches('.rm-places'))) {
          const row = [...t.querySelectorAll('tbody tr')].find((r) => getComputedStyle(r).display === 'table-row' && r.children.length > 1);
          if (!row) continue;
          const second = left(row.children[1]);
          const aside = left(t) > c.left + 1; // beside a heading: the nearest column of the page
          const by = t.matches('.tbl--pairs') || aside ? second - c.left - Math.round((second - c.left) / step) * step : second - axis;
          out.push({ kind: 'tables', by, what: t.className }, { kind: 'tables', by: aside ? left(t) - axis : left(t) - c.left, what: `${t.className} left` }, { kind: 'tables', by: t.getBoundingClientRect().right - c.right, what: `${t.className} right` });
        }
        const add = (kind: 'lines' | 'lists' | 'quiet', sel: string) => document.querySelectorAll(sel).forEach((e) => { if (shown(e)) out.push({ kind, by: left(e) - axis, what: (e.textContent ?? '').trim().slice(0, 30) }); });
        add('lines', 'main .fold__way');
        if (cols === 12) { add('lists', 'main .rows--side > * > :last-child'); add('quiet', 'main .sec--aside .sec__head + *'); }
        return out;
      });
      for (const g of got) { seen[g.kind]++; if (Math.abs(g.by) > 1.5) off.push(`/${path} ${g.kind} «${g.what}» ${g.by.toFixed(1)}`); }
    }
    expect(off).toEqual([]);
    expect(seen.tables).toBeGreaterThanOrEqual(18);
    expect(seen.lines).toBeGreaterThanOrEqual(20);
    if (width >= 1120) { expect(seen.lists).toBeGreaterThan(40); expect(seen.quiet).toBeGreaterThan(20); }
  });
}

// The gaps a reader sees between blocks. Out of the count: marks that sit on the line of a text by its letters (SETKA, point 6). The step of 144
// stands round one thing on the whole site, the example.
for (const width of [390, 1440]) {
  test(`vertical spacing comes from 8, 24, 48 and 96, and 144 round the example, at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of BOTH) {
      await open(page, path);
      const off = await page.evaluate(() => {
        const ok = new Set([0, 8, 24, 48, 96]);
        const out = new Set<string>();
        document.querySelectorAll('main *').forEach((e) => {
          if (!e.getClientRects().length || e.matches('.rm-mark')) return;
          const s = getComputedStyle(e);
          for (const p of ['marginTop', 'marginBottom', 'paddingTop', 'paddingBottom', 'rowGap'] as const) {
            const v = Math.abs(parseFloat(s[p]));
            if (!Number.isNaN(v) && !ok.has(v) && !(v === 144 && e.matches('.sec--loud'))) out.add(`${e.tagName.toLowerCase()}.${e.className} ${p} ${s[p]}`);
          }
        });
        return [...out];
      });
      expect(off, `/${path}`).toEqual([]);
    }
  });
}

test('a single command stands on the middle line of its copy button', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, 'install/');
  const gaps = await page.locator('main .codebox').evaluateAll((els) => els.filter((e) => e.querySelectorAll('.cmd').length === 1).map((e) => {
    const mid = (r: DOMRect) => (r.top + r.bottom) / 2;
    const cmd = e.querySelector('.cmd')!.getBoundingClientRect();
    return cmd.height > 30 ? 0 : Math.abs(mid(cmd) - mid(e.querySelector('.copy')!.getBoundingClientRect()));
  }));
  expect(gaps.length).toBeGreaterThan(5);
  for (const g of gaps) expect(g).toBeLessThanOrEqual(1);
});

// What the eye measures by: the baseline of a line and the top of its capitals, taken from the letters and not from the box of the line. A line may hold
// letters of two sizes (a command in a sentence): its top is the one of the tallest capital.
const LETTERS = `window.letters = (el, which) => {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const c = document.createElement('canvas').getContext('2d');
  const pieces = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (!n.data.trim() || !n.parentElement.getClientRects().length || n.parentElement.closest('.vh')) continue;
    const s = getComputedStyle(n.parentElement);
    c.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
    const m = c.measureText('Н');
    const r = document.createRange();
    r.selectNodeContents(n);
    for (const b of r.getClientRects()) if (b.width > 1) pieces.push({ base: b.top + m.fontBoundingBoxAscent, tall: m.actualBoundingBoxAscent });
  }
  if (!pieces.length) return null;
  const at = pieces.reduce((a, b) => (which === 'last' ? (b.base > a.base + 4 ? b : a) : b.base < a.base - 4 ? b : a)).base;
  const line = pieces.filter((p) => Math.abs(p.base - at) <= 4);
  const base = line.reduce((a, b) => (b.tall > a.tall ? b : a)).base;
  return { cap: base - Math.max(...line.map((p) => p.tall)), base };
};`;
type Letters = (e: Element, which?: 'first' | 'last') => { cap: number; base: number } | null;

// Grid law, items 11 and 14. The eye measures the words beside a button by its edge, not by the words inside it. A paragraph beside a button begins with its capitals at the upper edge of the
// button; one line alone stands on the line of the button's own words; on a phone the words stand 8 under the button. And from the heading of a step
// the eye sees one distance to a button and to a line.
for (const width of [390, 601, 768, 1024, 1120, 1440]) {
  test(`the words beside a button go by its edge, one line alone by its word, at ${width}; from the heading of a step a button and a line stand as far`, async ({ page }) => {
    await page.addInitScript(LETTERS);
    await page.setViewportSize({ width, height: 900 });
    const kinds = { paragraph: 0, line: 0, under: 0, head: 0 };
    for (const [path, ways] of [['', ['chatgpt', 'claude', 'chat', 'agent']], ['install/', ['chatgpt', 'claude', 'chat', 'agent', 'other']]] as const) {
      await page.goto(`/${path}`);
      await page.evaluate(() => document.fonts.ready);
      for (const way of ways) {
        await page.locator(`[data-way="${way}"]`).click();
        const got = await page.evaluate(() => {
          const letters = (window as unknown as { letters: Letters }).letters;
          const seen = (e: Element | null): e is Element => !!e?.getClientRects().length;
          const rows = [...document.querySelectorAll('.way__row')].filter(seen).map((row) => {
            const [button, words] = [row.querySelector(':scope > .btn')!, row.querySelector(':scope > .way__text')!];
            const [b, w] = [button.getBoundingClientRect(), letters(words)!];
            const under = words.getBoundingClientRect().top >= b.bottom;
            const caption = row.querySelector(':scope > .label');
            const alone = words.children.length === 1 && words.firstElementChild!.getBoundingClientRect().height < 40;
            return { name: button.textContent!.trim(), kind: under ? 'under' : alone ? 'line' : 'paragraph', by: under ? (caption ?? words).getBoundingClientRect().top - b.bottom : alone ? w.base - letters(button)!.base : w.cap - b.top };
          });
          const heads = [...document.querySelectorAll('.start .title')].filter(seen).flatMap((h) => {
            const next = [...document.querySelectorAll('.start :is(.way__row > .btn, .way > p, .check > p, .fold__name)')].find((e) => seen(e) && h.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING);
            const rings = h.nextElementSibling?.matches('.choices');
            return rings || !next ? [] : [{ name: h.textContent!.trim(), kind: 'head' as const, by: (next.matches('.btn') ? next.getBoundingClientRect().top : letters(next)!.cap) - letters(h, 'last')!.base }];
          });
          return [...rows, ...heads];
        });
        for (const g of got) {
          // Half a pixel over the law's four is the rounding of WebKit, which sets a baseline on a whole pixel.
          const [least, most] = { paragraph: [0, 4.5], line: [-1, 1], under: [8, 8], head: [20, 26] }[g.kind]!;
          kinds[g.kind as keyof typeof kinds]++;
          expect(g.by, `/${path} ${way} at ${width}: ${g.kind} «${g.name}»`).toBeGreaterThanOrEqual(least);
          expect(g.by, `/${path} ${way} at ${width}: ${g.kind} «${g.name}»`).toBeLessThanOrEqual(most);
        }
      }
    }
    expect(kinds.head).toBeGreaterThanOrEqual(9);
    if (width === 390) expect(kinds.under).toBeGreaterThanOrEqual(12);
    else { expect(kinds.paragraph).toBeGreaterThanOrEqual(7); expect(kinds.paragraph + kinds.line).toBeGreaterThanOrEqual(12); }
    if (width >= 1024) expect(kinds.line).toBeGreaterThanOrEqual(2);
  });
}

test('the two halves of a line that opens stand on one line of type; no button stands inside a paragraph, where it would press the lines apart', async ({ page }) => {
  await page.addInitScript(LETTERS);
  for (const width of [601, 1120, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of BOTH) {
      await open(page, path);
      const got = await page.evaluate(() => {
        const letters = (window as unknown as { letters: Letters }).letters;
        return {
          halves: [...document.querySelectorAll('.fold > summary')].filter((s) => s.querySelector('.fold__way')?.getClientRects().length).map((s) => [s.textContent, Math.abs(letters(s.querySelector('.fold__name')!)!.base - letters(s.querySelector('.fold__way')!)!.base)] as const).filter(([, d]) => d > 0.6),
          inside: document.querySelectorAll('main p .btn').length,
        };
      });
      expect(got, `/${path} at ${width}`).toEqual({ halves: [], inside: 0 });
    }
  }
});

// Grid law, item 13: a caption and a small heading are read with what they stand nearest to. By the letters, to one decimal: not less than 1.7 times
// nearer to their own; WebKit sets a baseline on a whole pixel, so each distance is known to a pixel. In the middle, as they stood, the number is 1.
test('a caption and a small heading stand nearer to their own words than to the words over them', async ({ page }) => {
  await page.addInitScript(LETTERS);
  for (const [width, least] of [[390, 60], [1440, 20]] as const) {
    await page.setViewportSize({ width, height: 900 });
    let seen = 0;
    for (const path of BOTH) {
      await open(page, path);
      const got = await page.evaluate((phone) => {
        const letters = (window as unknown as { letters: Letters }).letters;
        const shown = (e: Element) => e.getClientRects().length > 0 && !e.closest('table');
        const box = (e: Element) => e.matches('.codebox, table, .btn');
        const before = (e: Element): Element | null => { let at: Element | null = e; while (at && !at.previousElementSibling) at = at.parentElement?.closest('.fold__body, main') === at.parentElement ? null : at.parentElement; return at?.previousElementSibling ?? null; };
        const names = [...document.querySelectorAll(phone ? '.fold__body > .h3, .pair dt' : '.fold__body > .h3')].filter(shown);
        return names.flatMap((n) => {
          const [over, own] = [before(n), n.nextElementSibling];
          if (!over || !own || !shown(over) || over.matches('.title')) return []; // under the name of its row the first caption is at home
          const above = letters(n)!.cap - (box(over) ? over.getBoundingClientRect().bottom : letters(over, 'last')?.base ?? NaN);
          const below = (box(own) ? own.getBoundingClientRect().top : letters(own)?.cap ?? NaN) - letters(n, 'last')!.base;
          return [{ name: n.textContent!.trim(), above, below }];
        });
      }, width === 390);
      seen += got.length;
      expect(got.filter((g) => !(Math.round((10 * (g.above + 1)) / (g.below - 1)) / 10 >= 1.7)), `/${path} at ${width}`).toEqual([]);
    }
    expect(seen, String(width)).toBeGreaterThan(least);
  }
});

// SETKA, item 5: a link alone on its line belongs to the paragraph over it, 8 under it; a list of lines that open stands 48 under the heading of its
// section, on /install/ as on /b2b/.
test('a link under its paragraph stands 8 px from it, a list of folded lines 48 from its heading, on every page', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const seen = { links: 0, lists: 0 };
    for (const path of BOTH) {
      await open(page, path);
      const got = await page.evaluate(() => {
        const gap = (a: Element, b: Element) => Math.round(b.getBoundingClientRect().top - a.getBoundingClientRect().bottom);
        const seen = (e: Element) => e.getClientRects().length > 0;
        const links = [...document.querySelectorAll('main .go')].filter((g) => seen(g) && g.previousElementSibling?.matches('p') && seen(g.previousElementSibling)).map((g) => [g.textContent!.trim(), gap(g.previousElementSibling!, g)] as const);
        const lists = [...document.querySelectorAll('main h2.headline')].filter(seen).flatMap((h) => {
          const next = h.nextElementSibling ?? h.parentElement!.nextElementSibling;
          return next?.firstElementChild?.matches('.fold') && !h.closest('.sec--aside') ? [[h.textContent!.trim(), gap(h, next)] as const] : [];
        });
        return { links, lists };
      });
      seen.links += got.links.length;
      seen.lists += got.lists.length;
      expect(got.links.filter(([, d]) => d !== 8), `/${path} at ${width}`).toEqual([]);
      expect(got.lists.filter(([, d]) => d !== 48), `/${path} at ${width}`).toEqual([]);
    }
    expect(seen.links).toBeGreaterThan(15);
    expect(seen.lists).toBeGreaterThanOrEqual(3);
  }
});

// Rubric R-42, «not more than two screens of a phone to one's platform». Until the funnel the only list was the thirteen lines, and the last
// one had to stand within 1688 px. Now the question with its five answers is on the first screen, and the fifth opens the nine it does not name right
// under it, with what to do in none of them at the end; nothing scrolls the reader away.
for (const width of [320, 390]) {
  test(`/install/ at ${width}: the choice is on the first screen, the fifth answer shows in its place the nine programs the others do not name, folded, all within two screens`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/install/');
    await page.evaluate(() => document.fonts.ready);
    const bottom = async (sel: string) => { const b = await page.locator(sel).boundingBox(); return (b?.y ?? Infinity) + (b?.height ?? 0); };
    expect(await bottom('#choices')).toBeLessThanOrEqual(844);
    await page.locator('#choices [data-way="other"]').click();
    expect(await page.evaluate(() => scrollY)).toBe(0);
    const above = ['claude-code', 'claude-ai', 'chatgpt', 'cursor'];
    const ids = (sel: string) => page.locator(`${sel} summary h3`).evaluateAll((hs) => hs.map((h) => h.id));
    expect(await ids('#platforms')).toEqual([...INSTALL_ANCHORS.filter((id) => !above.includes(id)), 'another-chat']);
    expect(await ids('#chosen')).toEqual(above);
    expect(await page.locator('.fold[open]').count()).toBe(0);
    expect(await bottom('#platforms')).toBeLessThanOrEqual(1688);
    for (const box of await page.locator('#platforms summary').all()) expect((await box.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(48);
    // «Ничего из этого»: the last line gives the short rules, and asks to install nothing.
    await page.locator('#another-chat').click();
    await expect(page.locator('details:has(#another-chat) .copy')).toHaveText('Скопировать правила');
  });
}

test('/install/: an address opens its platform, from another page and on the page itself, twice in a row', async ({ page }) => {
  await page.goto('/install/#notion');
  await expect(page.locator('details:has(h3#notion)')).toHaveAttribute('open', '');
  expect(await page.locator('.fold[open]').count()).toBe(1);
  const cursor = page.locator('details:has(h3#cursor)');
  // The page itself has no link to a line of its own; an old one in a letter or in the README still brings the reader to it, a second time too.
  await page.evaluate(() => { document.querySelector('h1')!.innerHTML += ' <a id="old" href="#cursor">Cursor</a>'; });
  for (const press of ['first', 'second']) {
    await page.locator('#old').click();
    await expect(cursor, press).toHaveAttribute('open', '');
    await page.locator('h3#cursor').click();
    await expect(cursor, press).not.toHaveAttribute('open', '');
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('/install/: a platform opens by a tap', async ({ page }) => {
    await page.goto('/install/#way-other');
    await page.locator('h3#openclaw').click();
    await expect(page.locator('.fold:has(h3#openclaw) .codebox')).toBeVisible();
  });
});

test('/install/: the terms stand first in every platform, then the steps; the last line gives the source and the day of the data', async ({ page }) => {
  await open(page, 'install/');
  for (const id of INSTALL_ANCHORS) {
    const body = page.locator(`.fold:has(h3#${id}) .fold__body > *`);
    await expect(body.first(), id).toContainText('Условия.');
    await expect(body.last(), id).toContainText(/^((?:Работает|Ставится) в\s[A-Z].+ \d+\.\d+\.\d+\. |В\sкаталоге ClawHub\s— версия \d+\.\d+\.\d+\. )?Источники?: .+\. Данные на\s\d+\s[а-я]+\s20\d\d\sгода\.$/);
    // Where the installation ran, the line says so; that the skill works, only where it has answered. The others give the page that tells how to install.
    const said = (await body.last().innerText()).match(/^(Работает|Ставится) в/)?.[1];
    expect(said, id).toBe(id === 'claude-code' ? 'Работает' : ['chatgpt', 'gemini', 'antigravity'].includes(id) ? 'Ставится' : undefined);
  }
});

// Ordinary readers do not know these words, and the dictionary of foreign words has no entries for them (plan, step 4.8). The site says
// something else, or explains the word in the sentence where it first stands. Texts taken whole from the plugin's files are not ours.
test('«плагин» is explained where a page first says it; «репозиторий» and «скрипт» are not used', async ({ page }) => {
  for (const path of RU.filter((p) => p !== 'b2b/')) {
    await open(page, path);
    const text = await page.evaluate(() => {
      const main = document.querySelector('main')!.cloneNode(true) as HTMLElement;
      main.querySelectorAll('.prose, pre, code').forEach((e) => e.remove());
      return (main.textContent ?? '').replace(/\s+/g, ' ');
    });
    expect(text.match(/.{0,40}(репозитори|скрипт).{0,20}/gi) ?? [], `/${path}`).toEqual([]);
    const at = text.search(/плагин/i);
    if (at >= 0) expect(text.slice(at, at + 160), `/${path}`).toMatch(/набор|дополнени/i);
  }
});
