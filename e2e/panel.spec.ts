// What the panel of 25.12.2026 found on the finished funnel (three readers of the built site), each finding as a behaviour of a page:
//   the button of the header never changes; the letters come once; a button keeps its width on a tablet and under a finger; the address
//   remembers the choice; every step has a way out; /b2b/ ends with its action; the English pages say that they are not translated yet.
import { test, expect, type Page } from '@playwright/test';
import { ACCENT } from './census';

const INNER = ['how/', 'rules/', 'about/', 'ai-text/', 'russia/', 'security/', 'roadmap/', 'support/', 'new/', 'changelog/', 'privacy/', 'terms/'];
const WAYS = ['chatgpt', 'claude', 'chat', 'agent'] as const;
const CTA = '.site-header a.connect';
const go = async (page: Page, path: string) => { await page.goto(`/${path}`); await page.evaluate(() => document.fonts.ready); };
const flat = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim();

// ---------- Loading ----------
test('the button of the header never changes: no script touches it while a page loads or is scrolled', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const turns: string[] = [];
    Object.assign(window, { turns });
    new MutationObserver((ms) => { for (const m of ms) { const e = m.target as Element; if (m.type === 'attributes' && e.matches('.connect') && m.oldValue !== e.className) turns.push(`${m.oldValue} -> ${e.className}`); } })
      .observe(document, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ['class'] });
  });
  for (const path of ['', ...INNER, 'en/', 'en/how/', '404.html', 'install/', 'b2b/']) {
    await go(page, path);
    await page.evaluate(() => scrollTo(0, 1500));
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => (window as unknown as { turns: string[] }).turns), `/${path}`).toEqual([]);
    expect(await page.locator(CTA).evaluate((e) => getComputedStyle(e).backgroundColor), `/${path}`).toBe('rgba(0, 0, 0, 0)');
  }
});

test('the two faces every page needs are asked for before the first paint, and nothing is loaded twice', async ({ page }) => {
  for (const path of ['', 'install/', 'how/', 'b2b/', 'en/about/', '404.html']) {
    await go(page, path);
    const ahead = page.locator('head link[rel="preload"][as="font"]');
    await expect(ahead, `/${path}`).toHaveCount(2);
    for (const l of await ahead.all()) { await expect(l).toHaveAttribute('type', 'font/woff2'); await expect(l).toHaveAttribute('crossorigin', /^(anonymous)?$/); }
    const hrefs = await ahead.evaluateAll((ls) => ls.map((l) => (l as HTMLLinkElement).href));
    const got = await page.evaluate(() => performance.getEntriesByType('resource').filter((r) => /\.woff2/.test(r.name)).map((r) => r.name));
    // What the page asked for ahead is all it loads: a third file means that a face the text needs was not among the two.
    expect([...got].sort(), `/${path}`).toEqual([...hrefs].sort());
    const used = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.unicodeRange.slice(0, 12)));
    if (path !== 'en/about/') expect(used.some((r) => /^U\+0*301/i.test(r)), `/${path}: ${used}`).toBe(true);
    expect(used.some((r) => /^U\+0*0-/i.test(r) || /^U\+0000/i.test(r)), `/${path}: ${used}`).toBe(true);
  }
});

// ---------- Widths ----------
for (const width of [601, 768, 1024, 1119]) {
  test(`the red button of a way takes three columns of eight at ${width}, its words stand beside it`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['', 'install/']) {
      await go(page, path);
      for (const way of WAYS) {
        await page.locator(`[data-way="${way}"]`).click();
        const m = await page.locator(`#way-${way} .way__row`).first().evaluate((r) => {
          const [row, btn, text] = [r, r.querySelector('.btn')!, r.querySelector('.way__text')!].map((e) => e.getBoundingClientRect());
          return { btn: btn.width, most: ((row.width - 7 * 24) / 8) * 3 + 2 * 24, beside: text.left >= btn.right };
        });
        expect(m.btn, `/${path} ${way}`).toBeLessThanOrEqual(m.most + 1);
        expect(m.beside, `/${path} ${way}`).toBe(true);
      }
    }
  });
}

for (const width of [390, 768, 820, 1024]) {
  test(`a copy button keeps its width while it answers, and the box around it its height, at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await go(page, 'install/');
    await page.evaluate(() => document.querySelectorAll<HTMLDetailsElement>('main details').forEach((d) => { d.open = true; }));
    const buttons = page.locator('main .codebox .copy');
    const n = await buttons.count();
    expect(n).toBeGreaterThan(10);
    const jumps: string[] = [];
    for (let i = 0; i < n; i++) {
      const b = buttons.nth(i);
      const size = () => b.evaluate((e) => [Math.round(e.getBoundingClientRect().width), Math.round(e.parentElement!.getBoundingClientRect().height)].join(' x '));
      const before = await size();
      await b.evaluate((e) => (e as HTMLElement).click());
      await expect(b).toHaveText(/^(Скопировано|Не скопировалось)$/);
      const after = await size();
      if (before !== after) jumps.push(`${i}: ${before} -> ${after}`);
    }
    expect(jumps).toEqual([]);
    // Once the label is back, nothing of the answer stays on the button.
    await expect(buttons.first()).not.toHaveText(/^(Скопировано|Не скопировалось)$/, { timeout: 4000 });
    expect(await buttons.first().evaluate((e) => (e as HTMLElement).style.minWidth)).toBe('');
  });
}

test('a command has room for its words: no box leaves it less than 20 signs to a line, whatever the width and the choice', async ({ page }) => {
  for (const width of [320, 390, 601, 667, 768, 900, 1024, 1119, 1120, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['', 'install/']) {
      await go(page, path);
      const narrow = await page.evaluate(() => {
        document.querySelectorAll<HTMLElement>('[data-for]').forEach((e) => { e.hidden = false; });
        document.querySelectorAll<HTMLDetailsElement>('main details').forEach((d) => { d.open = true; });
        return [...document.querySelectorAll<HTMLElement>('main .codebox__text--cmd')].filter((e) => e.getClientRects().length).map((e) => { const s = getComputedStyle(e); return [Math.floor((e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)) / (parseFloat(s.fontSize) * 0.61)), e.textContent!.trim().slice(0, 30)] as const; }).filter(([n]) => n < 20);
      });
      expect(narrow, `/${path} at ${width}`).toEqual([]);
    }
  }
});

test('/roadmap/: the names of the stations stand apart from each other on a phone', async ({ page }) => {
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await go(page, 'roadmap/');
    // By the lines of letters: two names on one line of the screen must have air between them, wherever their boxes are.
    const gaps = await page.locator('.rm-heads').evaluate((h) => {
      const lines = [...h.children].map((e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()]; });
      return lines.slice(1).map((mine, i) => Math.min(99, ...lines[i].flatMap((a) => mine.filter((b) => a.top < b.bottom && b.top < a.bottom).map((b) => Math.round(b.left - a.right)))));
    });
    for (const g of gaps) expect(g, `${width}: ${gaps}`).toBeGreaterThanOrEqual(8);
  }
});

// ---------- The choice ----------
test('the address remembers the choice: a reload and the way back keep it, and it adds no step to the history', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await go(page, 'install/#way-claude');
  const steps = await page.evaluate(() => history.length);
  await page.locator('[data-way="agent"]').click();
  await expect(page).toHaveURL('/install/#way-agent');
  expect(await page.evaluate(() => history.length)).toBe(steps);
  await page.reload();
  await expect(page.locator('#choices [aria-pressed="true"]')).toHaveAttribute('data-way', 'agent');
  for (const way of WAYS) {
    await go(page, '');
    await page.locator(`[data-way="${way}"]`).click();
    await page.evaluate(() => scrollTo(0, 1200));
    await page.locator(CTA).click();
    await expect(page).toHaveURL(`/install/#way-${way}`);
    await page.goBack();
    await expect(page.locator('#choices [aria-pressed="true"]'), way).toHaveAttribute('data-way', way);
    await expect(page.locator(`#way-${way}`), way).toBeVisible();
  }
});

test('on /install/ «Подключить» answers a press of the mouse with a frame around the chosen tile, and the frame leaves with the focus', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await go(page, 'install/');
  const tile = page.locator('#choices [aria-pressed="true"]');
  const frame = () => tile.evaluate((e) => { const s = getComputedStyle(e); return `${s.outlineStyle} ${s.outlineWidth}`; });
  expect(await frame()).not.toBe('solid 2px');
  for (const press of ['first', 'second']) {
    await page.locator(CTA).click();
    await expect(tile, press).toBeFocused();
    await expect.poll(frame, press).toBe('solid 2px');
    await page.locator('h1').click();
    await expect.poll(frame, press).not.toBe('solid 2px');
  }
});

test('a phone 360 wide: whatever its height and whenever the letters arrive, its first screen has the question, its four answers and a way to the installation; from 664 the red button too', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  for (const late of [0, 400]) {
    if (late) await page.route(/\.woff2/, async (r) => { await new Promise((ok) => setTimeout(ok, late)); await r.continue(); });
    for (const height of [600, 640, 664, 700, 780]) {
      await page.setViewportSize({ width: 360, height });
      await go(page, '');
      await page.waitForTimeout(100);
      for (const what of ['#h-start', '#choices', CTA, ...(height >= 664 ? ['main .btn--primary >> visible=true >> nth=0'] : [])]) { const b = await page.locator(what).boundingBox(); expect(b!.y + b!.height, `360 x ${height}, letters ${late} ms late: ${what}`).toBeLessThanOrEqual(height); }
    }
  }
});

test('the way back gives each choice its own answer: from the short rules of a chat to the button of ChatGPT and on again', async ({ page }) => {
  for (const path of ['', 'install/']) {
    await go(page, path);
    await page.goto(`/${path}#way-chat`); // an address in a letter, or a link from another page
    await expect(page.locator('#choices [aria-pressed="true"]')).toHaveAttribute('data-way', 'chat');
    await page.goBack();
    await expect(page.locator('#choices [aria-pressed="true"]')).toHaveAttribute('data-way', 'chatgpt');
    await expect(page.locator('main .btn--primary:visible').first()).toHaveText('Добавить в ChatGPT');
    await page.goForward();
    await expect(page.locator('#choices [aria-pressed="true"]')).toHaveAttribute('data-way', 'chat');
  }
});

// ---------- Ways out ----------
for (const path of ['', 'install/']) {
  test(`ChatGPT on /${path} has a way out when the card does not open: the short rules, one press away, in the same place`, async ({ page }) => {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await go(page, path);
      // On the home page the button stands beside the red one; on /install/ it is in the line that opens.
      const help = page.locator(path ? '#way-chatgpt details' : '#way-chatgpt');
      await help.locator(path ? 'summary' : '.copy').scrollIntoViewIfNeeded();
      const y = await page.evaluate(() => scrollY);
      if (path) {
        await expect(help.locator('summary')).toHaveText(/^Карточка не\sоткрылась или нет\s«\+»$/);
        await help.locator('summary').click();
      }
      await expect(help.locator('.copy')).toHaveText('Скопировать правила');
      await expect(help.locator('.copy')).toBeVisible();
      // The answer of the reader stays his: the ring of ChatGPT, its red button, the screen.
      expect(await page.evaluate(() => scrollY)).toBe(y);
      await expect(page.locator('#choices [aria-pressed="true"]')).toHaveAttribute('data-way', 'chatgpt');
      await expect(page.locator('main .btn--primary:visible').first()).toHaveText('Добавить в ChatGPT');
      if (path) await expect(help).toContainText(/Шаг\s3 пропустите: номеров правил в\sответе не\sбудет\./);
    }
  });
}

test('on the home page every way has a way out: the fifth answer of /install/, and nothing else leads away beside the button', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await go(page, '');
  for (const way of WAYS) {
    await page.locator(`[data-way="${way}"]`).click();
    expect(await page.locator(`#way-${way} .go`).evaluateAll((as) => as.map((a) => a.getAttribute('href'))), way).toEqual(['/install/#way-other']);
  }
  await page.locator('#way-agent .go').click();
  await expect(page.locator('#platforms')).toBeInViewport();
});

test('step three says under itself what to do when the answer is another one: for the program of the reader, for all of them, and whom to write to', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const own = { chatgpt: /^В\sChatGPT откройте новый чат, наберите «@», выберите ru-text/, claude: /^В\sClaude откройте новый чат, наберите «\/», выберите ru-text/, agent: /^Агент подхватывает навыки при старте сессии/, other: /^Агент подхватывает навыки при старте сессии/ };
  for (const [way, words] of Object.entries(own)) {
    await page.goto('/404.html'); // a full load: a change of the hash alone leaves the line as the last reader left it
    await go(page, `install/#way-${way}`);
    const help = page.locator('.check details');
    await expect(help, way).not.toHaveAttribute('open', '');
    await page.locator('[data-answer="no"]').click();
    await expect(help, way).toHaveAttribute('open', '');
    await expect(page.locator('#next'), way).toBeHidden();
    const seen = help.locator('p:visible');
    await expect(seen, way).toHaveCount(3);
    await expect(seen.first(), way).toHaveText(words);
    await expect(seen.nth(1), way).toHaveText(/^Исправлено верно, а\sномера нет\? Попросите: «Открой справочник типографики и\sназови номер»\.$/);
    await expect(seen.last(), way).toHaveText(/^Не\sпомогло\s— напишите автору\.$/);
    await expect(seen.last().locator('a'), way).toHaveAttribute('href', '/support/');
    await expect(help.locator('.codebox:visible'), way).toHaveCount(way === 'agent' || way === 'other' ? 1 : 0);
  }
  await expect(page.locator('.check .codebox code')).toHaveText(/^find ~ -name SKILL\.md/);
  // The old address of this help still brings to it, open.
  await go(page, 'install/#not-loaded');
  await expect(page.locator('.check details')).toHaveAttribute('open', '');
  await expect(page.locator('[data-answer="no"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#h-reply')).toBeInViewport();
  // One answer at a time; another program is asked about anew.
  await page.locator('[data-answer="yes"]').click();
  await expect(page.locator('.check details')).not.toHaveAttribute('open', '');
  await expect(page.locator('[data-answer][aria-pressed="true"]')).toHaveText('Да');
  await expect(page.locator('#next')).toBeVisible();
  await page.locator('[data-way="agent"]').click();
  await expect(page.locator('[data-answer][aria-pressed="true"]')).toHaveCount(0);
  await expect(page.locator('#next')).toBeHidden();
});

test('/b2b/ ends with its action: «Написать в Telegram» and the mail, on the last screen of a phone and of a computer', async ({ page }) => {
  for (const [width, height] of [[390, 844], [1440, 900]] as const) {
    await page.setViewportSize({ width, height });
    await go(page, 'b2b/');
    const end = page.locator('main > section').last();
    await expect(end.locator('a.btn--primary')).toHaveText(/Написать в\sTelegram/);
    await expect(end.locator('a.btn--primary')).toHaveAttribute('href', 'https://t.me/nafigator');
    await expect(end.locator('a.btn[href="mailto:contact@ru-text.org"]')).toBeVisible();
    await end.locator('a.btn--primary').scrollIntoViewIfNeeded();
    await expect(page.locator('main a.btn--primary:visible')).toHaveCount(2);
    expect(await page.locator('main a.btn--primary').evaluateAll((bs) => bs.filter((b) => { const r = b.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).length)).toBe(1);
  }
});

// ---------- The look ----------
test('the red button under the pointer keeps its label readable in both themes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await go(page, '');
    const red = page.locator('main .btn--primary:visible').first();
    await red.hover();
    const ratio = await red.evaluate((e) => {
      const rgb = (c: string) => c.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      const s = getComputedStyle(e);
      const paper = rgb(getComputedStyle(document.body).backgroundColor);
      const mix = (c: number[]) => c.map((v, i) => v * Number(s.opacity) + paper[i] * (1 - Number(s.opacity)));
      const lum = (c: number[]) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
      const [hi, lo] = [lum(mix(rgb(s.color))), lum(mix(rgb(s.backgroundColor)))].sort((a, b) => b - a);
      return (hi + 0.05) / (lo + 0.05);
    });
    expect(ratio, scheme).toBeGreaterThanOrEqual(4.5);
  }
});

test('under a heading alone the text starts 24 px below, on every page; on a computer a quiet section sets them side by side', async ({ page }) => {
  let seen = 0;
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['install/', 'how/', 'rules/', 'ai-text/', 'russia/', 'about/', 'roadmap/', 'new/', 'changelog/', 'privacy/', 'terms/', 'security/', 'support/']) {
      await go(page, path);
      const gaps = await page.locator('main .sec__head').evaluateAll((hs, aside) => hs.flatMap((h) => {
        const next = h.nextElementSibling;
        const first = next?.firstElementChild;
        const p = first?.matches('.prose') ? first.firstElementChild : first; // the text of a plugin's file stands in a block of its own
        if ((aside && h.closest('.sec--aside')) || h.children.length !== 1 || h.firstElementChild!.tagName !== 'H2' || !next?.matches('.stack, .prose, .tight') || p?.tagName !== 'P') return [];
        return [Math.round(p.getBoundingClientRect().top - h.getBoundingClientRect().bottom)];
      }), width === 1440);
      seen += gaps.length;
      expect(gaps.filter((g) => g !== 24), `/${path} at ${width}`).toEqual([]);
    }
  }
  expect(seen).toBeGreaterThan(20);
});

test('on a phone the next thing under a heading starts 24 px below when it is text, and 48 when it is a list, a table, a button or a drawing', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let seen = 0;
  for (const path of ['', 'install/', 'how/', 'rules/', 'ai-text/', 'russia/', 'b2b/', 'security/', 'about/', 'support/', 'new/', 'changelog/', 'roadmap/', 'privacy/', 'terms/', '404.html', 'dashboard/']) {
    await go(page, path);
    const gaps = await page.locator('main .sec__head').evaluateAll((heads) => heads.map((h) => {
      const sec = h.parentElement!;
      // A drawing that stands over the first words, and not beside them, is the next thing itself: its edge is measured, for it has no letters.
      const pic = [...sec.querySelectorAll('.pic')].find((p) => !h.contains(p));
      const walk = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let t = walk.nextNode(); t; t = walk.nextNode()) {
        const el = t.parentElement!;
        if (h.contains(t) || !t.nodeValue!.trim() || el.closest('.vh, script, thead')) continue;
        range.selectNodeContents(t);
        const line = range.getClientRects()[0];
        if (!line || line.height < 4) continue;
        const button = el.closest('.btn, summary')?.getBoundingClientRect().top;
        if (pic && pic.getBoundingClientRect().bottom <= line.top) return { name: h.textContent!.trim().slice(0, 30), gap: Math.round(pic.getBoundingClientRect().top - h.getBoundingClientRect().bottom) };
        const top = button ?? line.top - Math.max(0, (parseFloat(getComputedStyle(el).lineHeight) - line.height) / 2);
        return { name: h.textContent!.trim().slice(0, 30), gap: Math.round(top - h.getBoundingClientRect().bottom) };
      }
      return null;
    }));
    for (const g of gaps) if (g) { seen += 1; expect([24, 48], `/${path} «${g.name}»: ${g.gap}`).toContain(g.gap); }
  }
  expect(seen).toBeGreaterThan(40);
});

test('/russia/: the legends of a table stand between its heading and the table, 24 from each, and a wrapped line stays clear of its square', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await go(page, 'russia/');
    for (const id of ['local', 'platforms']) {
      const m = await page.locator(`section[aria-labelledby="${id}"]`).evaluate((sec) => {
        const box = (q: string) => sec.querySelector(q)!.getBoundingClientRect();
        const legends = [...sec.querySelectorAll('.legends .legend')].map((e) => e.getBoundingClientRect());
        const text = document.createRange();
        const words = sec.querySelector('.legends .legend')!;
        text.selectNodeContents(words.lastChild!);
        return { above: legends[0].top - (sec.querySelector('.stack') ?? sec.querySelector('.sec__head'))!.getBoundingClientRect().bottom, below: box('table').top - legends.at(-1)!.bottom, between: legends[1].top - legends[0].bottom,
          clear: Math.min(...[...text.getClientRects()].map((r) => r.left)) - words.getBoundingClientRect().left };
      });
      expect([Math.round(m.above), Math.round(m.between), Math.round(m.below)], `${id} at ${width}`).toEqual([24, 8, 24]);
      expect(m.clear, `${id} at ${width}`).toBeGreaterThanOrEqual(19);
    }
    // The marks the page opens with are its answer: the size of a name, not of a note.
    for (const size of await page.locator('.answers .mk').evaluateAll((els) => els.map((e) => getComputedStyle(e).fontSize))) expect(size).toBe('20px');
  }
});

test('the opening quote of the first heading hangs outside the text: its letters and the lines under it share one edge', async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await go(page, '');
    const m = await page.evaluate(() => {
      const at = (e: Element, i: number) => { const n = document.createTreeWalker(e, NodeFilter.SHOW_TEXT).nextNode() as Text; const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1); return g.getBoundingClientRect(); };
      return { quote: at(document.querySelector('h1')!, 0).left, letter: at(document.querySelector('h1')!, 1).left, text: at(document.querySelector('.hero .lead')!, 0).left };
    });
    expect(m.quote, String(width)).toBeGreaterThanOrEqual(0);
    expect(Math.abs(m.letter - m.text), String(width)).toBeLessThanOrEqual(2);
  }
});

test('«К содержимому» stands on the edge of the content and does not cut the mark', async ({ page, browserName }) => {
  for (const width of [390, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    const skip = page.locator('.skip');
    await expect(skip).toBeFocused();
    expect(Math.abs((await skip.boundingBox())!.x - (await page.locator('.site-header .lockup').boundingBox())!.x), String(width)).toBeLessThanOrEqual(1);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  test('the tile of the way on the screen is marked, the words take the place of a button that cannot work, and the header is calm on every page', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    for (const [address, way] of [['install/', 'chatgpt'], ['install/#way-claude', 'claude'], ['install/#way-chat', 'chat'], ['install/#way-agent', 'agent'], ['install/#way-other', 'other'], ['install/#copilot', 'other']] as const) {
      await page.goto('/404.html');
      await page.goto(`/${address}`);
      const marked = await page.locator('.choices--links a').evaluateAll((as) => as.filter((a) => getComputedStyle(a, '::before').borderTopWidth === '6px').map((a) => a.getAttribute('href')));
      expect(marked, address).toEqual([`/install/#way-${way}`]);
      const rows = await page.locator(`#way-${way} .way__row`).evaluateAll((rs) => rs.map((r) => ({ left: r.getBoundingClientRect().left, words: r.querySelector('.way__text')!.getBoundingClientRect().left, link: !!r.querySelector('a.btn') })));
      expect(rows.length, address).toBe(way === 'other' ? 0 : way === 'claude' ? 2 : 1);
      for (const row of rows) expect(row.words > row.left + 1, address).toBe(row.link);
    }
    // the buttons of the choice cannot work: one row on the screen, the links
    for (const path of ['', 'install/']) {
      await page.goto(`/${path}`);
      await expect(page.locator('.choices--links'), path).toBeVisible();
      await expect(page.locator('.choices--buttons'), path).toBeHidden();
    }
    for (const path of ['', 'how/', 'about/']) {
      await page.goto(`/${path}`);
      expect(ACCENT.light, `/${path}`).not.toContain(await page.locator(CTA).evaluate((e) => getComputedStyle(e).backgroundColor));
    }
  });
});
