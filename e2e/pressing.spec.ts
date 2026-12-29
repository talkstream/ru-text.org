// The law of pressing (DESIGN.md, «What a press does»). A mark before the words: the reader stays. A mark after the words: he leaves.
//   ›  before a name     the answer opens under this line, the screen does not move
//   ○  before the words  a choice, and the reader alone makes it
//   sheets before words  a button that copies
//   →  after the words   another page of the site        a thin line in its place inside a sentence
//   ↗  after the words   another site, in a new tab      the same
//   ↓                    only in the contents of /rules/ and /ai-text/
// Every place of every page that can be pressed, in both languages, is read here: its look, the side of its mark and what it does.
import { test, expect, type Page } from '@playwright/test';
import { SITE } from './pages';

const RU = [...SITE, 'dashboard/', '404.html'];
/** Both versions of the site: the law does not know the language of a page. */
const BOTH = [...RU, ...RU.filter((p) => p !== '404.html').map((p) => `en/${p}`)];
const go = async (page: Page, path: string) => { await page.goto(`/${path}`); await page.evaluate(() => document.fonts.ready); };
/** Everything a page has is laid open: the ways that are not chosen, the lines that are shut. */
const unfold = (page: Page) => page.evaluate(() => {
  document.querySelectorAll<HTMLDetailsElement>('main details').forEach((d) => { d.open = true; });
  document.querySelectorAll<HTMLElement>('[data-for], #result').forEach((e) => { e.hidden = false; });
});

interface Place { name: string; act: string; sign: string; side: string; line: boolean; wrong: string }
const places = (page: Page): Promise<Place[]> => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main :is(a[href], button, summary, input, select, [role="button"], [tabindex]:not([tabindex="-1"]))')].filter((e) => e.getClientRects().length).map((e) => {
  const a = e as HTMLAnchorElement;
  const url = e.matches('a') ? new URL(a.href) : null;
  const act = !url ? (e.matches('summary') ? 'open' : e.matches('.copy') ? 'copy' : e.matches('[data-way], [data-answer]') ? 'choose' : e.matches('form button') ? 'run' : 'unknown')
    : url.protocol === 'mailto:' ? 'mail' : url.origin !== location.origin ? 'site' : url.pathname !== location.pathname ? 'page' : 'here';
  const icons = [...e.querySelectorAll('svg.icon')];
  const ring = parseFloat(getComputedStyle(e, '::before').width) === 20 && getComputedStyle(e, '::before').borderTopLeftRadius === '50%';
  const sign = ring ? 'ring' : icons.map((i) => [...i.classList].find((c) => c.startsWith('icon--'))!.slice(6)).join('+') || (e.querySelector('mark') ? 'wave' : 'none');
  // The words that are seen: where the mark stands among them.
  const words: Node[] = [];
  const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) if (walker.currentNode.textContent!.trim() && !walker.currentNode.parentElement!.closest('.vh')) words.push(walker.currentNode);
  const follows = (n: Node) => Boolean(icons[0]?.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING);
  const side = ring ? 'before' : !icons.length ? '' : words.every(follows) ? 'before' : words.every((n) => !follows(n)) ? 'after' : 'among';
  const s = getComputedStyle(e);
  const line = s.textDecorationLine.includes('underline') && s.textDecorationStyle !== 'wavy';
  const button = e.matches('.btn');
  const red = e.matches('.btn--primary');
  const contents = Boolean(e.closest('.contents'));
  const text = (e.innerText ?? '').replace(/\s+/g, ' ').trim();
  const tab = a.target === '_blank' && /\bnoopener\b/.test(a.rel) && document.getElementById(a.getAttribute('aria-describedby') ?? '')?.textContent?.replace(/\s/g, ' ') === (document.documentElement.lang === 'en' ? 'opens in a new tab' : 'откроется в новой вкладке');
  const same = !a.target && !a.getAttribute('aria-describedby');
  // In a sentence, or in a row of links parted by commas, a link has the line; alone on its line it has the mark.
  const alone = line ? !(e.closest('p, li, td, dd, .lead')?.textContent ?? '').replace(e.textContent ?? '', '').trim() : false;
  const law: Record<string, () => string> = {
    open: () => (sign === 'fold' && side === 'before' ? '' : 'a line that opens has › before its name'),
    choose: () => (sign === 'ring' ? '' : 'a choice has the ring before its words'),
    copy: () => (sign === 'copy' && side === 'before' && button && /^(Скопировать|Copy) /.test(text) ? '' : 'a button that copies has the sheets and says «Скопировать…»'),
    mail: () => (sign !== 'none' ? 'an address of mail has no mark' : !same ? 'mail opens no tab' : button ? (/^(Написать на|Write to) \S+@\S+$/.test(text) ? '' : 'the button of mail has a verb') : line ? '' : 'an address of mail has the line'),
    site: () => (!tab ? 'another site: a new tab, noopener, and the words about the tab' : button ? (red && sign === 'out' && side === 'after' ? '' : 'a red button that leaves has ↗ after its words') : line ? (sign === 'none' ? (alone ? 'alone on its line a link has ↗, not a line' : '') : 'a line and an arrow together') : sign === 'out' && side === 'after' ? '' : 'another site has ↗ after the words'),
    page: () => (!same ? 'a page of the site opens in this tab' : button ? (red && sign === 'none' ? '' : 'a button to a page is red and has no mark') : e.matches('.choice') ? '' : line ? (sign === 'none' ? (alone ? 'alone on its line a link has →, not a line' : '') : 'a line and an arrow together') : sign === 'on' && side === 'after' ? '' : 'another page has → after the words'),
    // The two buttons of a form act on the page itself: no mark, and only the one that sends is red.
    run: () => (sign === 'none' && button && red === ((e as HTMLButtonElement).type === 'submit') ? '' : 'a button of a form has no mark, and the one that sends is red'),
    here: () => (e.matches('.choice, .spot') || (e.matches('[href="#h-fines"]') && line && !alone) ? // on /law/ the short answer names two sums, the table below has them all
      '' : contents && sign === 'down' && side === 'after' ? '' : 'only the contents of a long page lead down the same page'),
    unknown: () => 'nobody knows what this does',
  };
  return { name: text.slice(0, 60), act, sign, side, line, wrong: law[act]() || (sign === 'down' && !contents ? '↓ out of the contents' : '') };
}));

for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`every place that can be pressed, at ${width}: its mark, the side of the mark and what it does agree`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const wrong: string[] = [];
    const count = new Map<string, number>();
    for (const path of BOTH) {
      await go(page, path);
      await unfold(page);
      const all = await places(page);
      expect(all.length, `/${path}`).toBeGreaterThan(0);
      for (const p of all) {
        const key = `${p.act} · ${p.line ? 'line' : p.sign}`;
        count.set(key, (count.get(key) ?? 0) + 1);
        if (p.wrong) wrong.push(`/${path} «${p.name}»: ${p.wrong} (${p.act}, ${p.sign} ${p.side}${p.line ? ', line' : ''})`);
      }
    }
    if (process.env.PRESSING) console.log(`${width}\n${[...count].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${String(n).padStart(4)}  ${k}`).join('\n')}`);
    expect(wrong).toEqual([]);
    // The one page of many links and the one of many lines are among the counted: the law is not read on an empty page.
    expect([...count.values()].reduce((a, n) => a + n, 0)).toBeGreaterThan(250);
    for (const key of ['open · fold', 'choose · ring', 'copy · copy', 'page · on', 'page · line', 'site · out', 'site · line', 'mail · line', 'mail · none', 'here · down', 'run · none']) expect(count.get(key) ?? 0, key).toBeGreaterThan(0);
  });
}

test('an arrow is a link: no arrow is written or drawn anywhere else in a text', async ({ page }) => {
  for (const path of BOTH) {
    await go(page, path);
    await unfold(page);
    const found = await page.evaluate(() => {
      const main = document.querySelector('main')!.cloneNode(true) as HTMLElement;
      main.querySelectorAll('pre, code').forEach((e) => e.remove()); // the rules for a chat are copied word for word, «было → стало» with them
      const drawn = [...document.querySelectorAll('main svg.icon')].filter((i) => !i.closest('a, button, summary')).length;
      return { written: (main.textContent ?? '').match(/.{0,20}[←-⇿➔-➾].{0,20}/g) ?? [], drawn };
    });
    expect(found, `/${path}`).toEqual({ written: [], drawn: 0 });
  }
});

test('the menu keeps its look: GitHub opens in a new tab too, and says so to a screen reader', async ({ page }) => {
  for (const path of ['', 'en/']) {
    await go(page, path);
    await page.locator('.nav-menu summary').click();
    const link = page.locator('.nav-menu__list a[href^="https://github.com/"]');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener');
    await expect(link).toHaveAccessibleDescription(path ? 'opens in a new tab' : /^откроется в\sновой вкладке$/);
    await expect(link).toHaveAccessibleName(path ? 'ru-text on GitHub' : 'ru-text на GitHub'); // the words about the tab are no part of the name
  }
});

test('↗ opens a second tab and leaves the first where it was: a red button, a link on its line, a link in a sentence', async ({ page, context }) => {
  await context.route(/^https:\/\/(?!ru-text)/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>x</title>' }));
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [path, sel] of [['install/', '#way-chatgpt .btn--primary'], ['changelog/', 'main .go'], ['russia/', 'section[aria-labelledby="have"] p a']] as const) {
    await go(page, path);
    const link = page.locator(sel).first();
    await link.scrollIntoViewIfNeeded();
    const y = await page.evaluate(() => scrollY);
    const [tab] = await Promise.all([context.waitForEvent('page'), link.click()]);
    // The tab is let through to its address before it is shut: shut on the way there, it once took the first tab with it (WebKit, under load, 26.12.2026).
    await tab.waitForURL((u) => u.protocol === 'https:');
    expect(new URL(tab.url()).origin, path).toBe(new URL((await link.getAttribute('href'))!).origin);
    expect([new URL(page.url()).pathname, await page.evaluate(() => scrollY)], path).toEqual([`/${path}`, y]);
    await tab.close();
  }
});

for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`› opens under its own line at ${width}: the screen does not move, the choice and the address stay, the answer begins where the line ends`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    let pressed = 0;
    for (const [path, ways] of [['', ['chatgpt', 'chat', 'agent']], ['install/', ['chatgpt', 'claude', 'chat', 'agent', 'other']], ['how/', []], ['b2b/', []], ['rules/', []], ['roadmap/', []]] as const) {
      await go(page, path);
      for (const way of ways.length ? ways : [null]) {
        if (way) await page.locator(`#choices [data-way="${way}"]`).click();
        for (const line of await page.locator('main summary:visible').all()) {
          expect(await line.evaluate((s) => (s.parentElement as HTMLDetailsElement).open), path).toBe(false);
          await line.scrollIntoViewIfNeeded();
          const at = () => page.evaluate(() => [scrollY, location.href, document.querySelector('#choices [aria-pressed="true"]')?.textContent ?? ''].join(' '));
          const [before, top] = [await at(), (await line.boundingBox())!.y];
          await line.click();
          const name = `/${path} ${way ?? ''} «${(await line.innerText()).slice(0, 40)}»`;
          expect(await at(), name).toBe(before);
          expect((await line.boundingBox())!.y, name).toBe(top);
          expect(await line.evaluate((s) => Math.round(s.nextElementSibling!.getBoundingClientRect().top - s.getBoundingClientRect().bottom)), name).toBe(0);
          pressed++;
          await line.click();
        }
      }
    }
    expect(pressed).toBeGreaterThan(30);
  });
}

test('a link carries the name of the place it leads to: the reader lands on the words he pressed', async ({ page }) => {
  const links = new Map<string, Set<string>>();
  for (const path of BOTH) {
    await go(page, path);
    await unfold(page);
    for (const [text, to] of await page.locator('main a.go').evaluateAll((as) => as.map((a) => [a.textContent!.replace(/\s+/g, ' ').trim(), (a as HTMLAnchorElement).pathname + (a as HTMLAnchorElement).hash, (a as HTMLAnchorElement).origin === location.origin] as const).filter(([, , here]) => here).map(([t, h]) => [t, h]))) links.set(to, (links.get(to) ?? new Set()).add(text));
  }
  expect(links.size).toBeGreaterThan(20);
  const wrong: string[] = [];
  for (const [to, texts] of links) {
    await page.goto(to);
    // The place: a heading or a question, the sign or the rule with its row, the answer of step 1 with its way; without a hash the page itself.
    const place = await page.evaluate(() => {
      const at = location.hash ? document.getElementById(location.hash.slice(1)) : document.querySelector('main .sec__head'); // «Для компаний» stands over its h1
      if (!at) return '';
      if (at.matches('.way')) return `${document.querySelector('#choices [aria-pressed="true"]')?.textContent} ${at.textContent}`;
      return (at.matches('li') ? at.querySelector('h3') : at.matches('tr') ? at.querySelector('th') : at)?.textContent ?? '';
    });
    const stems = (s: string) => (s.toLowerCase().replace(/\u00ad/g, '').replace(/ё/g, 'е').match(/[\p{L}\d]{3,}/gu) ?? []).map((w) => w.slice(0, 5));
    const has = new Set(stems(to === '/' ? 'Главная' : to === '/en/' ? 'Home' : place));
    for (const t of texts) if (!stems(t).some((w) => has.has(w))) wrong.push(`«${t}» → ${to}: «${place.replace(/\s+/g, ' ').trim().slice(0, 60)}»`);
  }
  expect(wrong).toEqual([]);
});

test('/install/: a line that opens answers to the end: inside it nothing leads up, down or to the next line, and every phrase and command has its button', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await go(page, 'install/');
  await unfold(page);
  const lines = page.locator('main .fold');
  expect(await lines.count()).toBeGreaterThan(18);
  expect(await lines.evaluateAll((fs) => fs.flatMap((f) => [...f.querySelectorAll<HTMLAnchorElement>('a')].filter((a) => a.pathname === location.pathname && a.origin === location.origin).map((a) => `${f.querySelector('summary')!.textContent}: ${a.textContent}`)))).toEqual([]);
  expect(await lines.evaluateAll((fs) => fs.flatMap((f) => [...f.querySelectorAll('.codebox')].filter((c) => !c.querySelector('.copy') && !c.closest('.nojs') && c.querySelector('code')?.id !== 'chat-rules').map((c) => c.textContent!.slice(0, 40))))).toEqual([]);
});
