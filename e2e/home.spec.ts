// The home page (RU): five blocks in the order of a reader's questions, the choice of the first screen, the example, the red,
// axe in both themes, no horizontal scroll. The way to the installation is in funnel.spec.ts, the budget of attention in attention.spec.ts.
// Built site, Chromium and WebKit.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { ACCENT, accentCensus, strayRed } from './census';
import { CHAT_RULES } from '../src/data/chat-rules';
import { EXAMPLE } from '../src/data/example';
import { PHRASE } from '../src/lib/copy';
import { title, type Slug } from '../src/lib/pages';
import { colour } from './colours';

const flat = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim();

test('five blocks: what it is, what I get, why, what still holds me, try it; each question leads to the page that answers it whole', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main h1')).toHaveText('«Вычитай этот текст»');
  await expect(page.locator('main h2')).toHaveText(['Где вы пишете?', /^Мысль ваша, а\sзвучит как машина$/, /^Зачем ru-text, если ИИ и\sтак правит$/, 'Перед тем как подключить', /^Попробуйте на\sсвоём тексте$/]);
  const names = (id: string) => page.locator(`section[aria-labelledby="${id}"] dt`).evaluateAll((ds) => ds.map((d) => (d.textContent ?? '').replace(/\s+/g, ' ')));
  expect(await names('h-why')).toEqual(['Правило у каждой правки', 'Правила открыты', 'Последнее слово за вами']);
  expect(await names('h-before')).toEqual(['Куда уйдёт мой текст?', 'Чего ru-text не проверяет?', 'Я в России. Что мне подойдёт?', 'Кто это делает?', 'А если нас целая команда?']);
  // A reader in Russia hears first of the AI he may have already.
  await expect(page.locator('section[aria-labelledby="h-before"] .rows > div').nth(2).locator('p')).toHaveText(/^ChatGPT или\sClaude, если уже\sесть\. Нет\s— ГигаЧат или\s«Алиса»: для\sних есть короткие правила\.$/);
  const ways = page.locator('section[aria-labelledby="h-before"] .go');
  expect(await ways.evaluateAll((as) => as.map((a) => [a.getAttribute('href'), a.textContent]))).toEqual((['security', 'how', 'russia', 'about', 'b2b'] as Slug[]).map((s) => [`/${s}/`, title(s, 'ru')]));
  // What the measurement did not show is not said: that with the rules more mistakes are gone than without them.
  expect(await page.locator('main').innerText()).not.toMatch(/больше ошибок|находит больше|навык|корпус|атом/i);
});

async function axe(page: Page, part = 'html') {
  const r = await new AxeBuilder({ page }).include(part).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
}

for (const width of [390, 1440]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`axe: no A or AA violations at ${width}, ${scheme} theme, with the menu shut and open`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/');
      expect(await axe(page)).toEqual([]);
      await page.locator('.nav-menu summary').click();
      await page.mouse.move(0, 0);
      await page.waitForTimeout(200);
      expect(await axe(page, '.site-header')).toEqual([]); // the page under an open menu is half covered, and is not what a reader is in
    });
  }
}

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`no horizontal scroll at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const m = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
    expect(m.s).toBe(m.c);
  });
}

test('axe in the dark theme chosen by the menu, not by the system', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => localStorage.setItem('ru-text:theme', 'dark'));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  expect(await axe(page)).toEqual([]);
});

for (const width of [390, 1440]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`red says two things, an error and the main action: ${width}, ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/');
      const hits = await accentCensus(page, ACCENT[scheme]);
      expect(strayRed(hits)).toEqual([]);
      for (const place of ['mark ', 'a.btn.btn--primary ', 'a.order ']) expect(hits.some((h) => h.startsWith(place)), place).toBe(true);
      // Two red buttons, the first screen and the end, far apart.
      const reds = await page.locator('.btn--primary:visible').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top + scrollY));
      expect(reds).toHaveLength(2);
      expect(reds[1] - reds[0]).toBeGreaterThan(2 * 900);
    });
  }
}

test('no pointer turns anything red, and a link alone on its line has an arrow and no line', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/');
  const go = page.locator('main .go:visible');
  expect(await go.count()).toBeGreaterThan(6);
  for (const a of await go.all()) {
    // A link that is a heading is as bright as a heading, by night too.
    const role = await a.evaluate((e) => Boolean(e.closest('h2, h3, .title'))) ? 'head' : 'fg';
    expect(await a.evaluate((e) => [getComputedStyle(e).textDecorationLine, getComputedStyle(e).color, e.querySelectorAll('svg').length])).toEqual(['none', colour('dark', role), 1]);
    // The arrow is tied to the last word: it never opens a line of its own.
    expect(await a.evaluate((e) => { const n = document.createTreeWalker(e.querySelector('.nw')!, NodeFilter.SHOW_TEXT).nextNode()!; const r = document.createRange(); r.selectNodeContents(n); return Math.abs(r.getBoundingClientRect().top - e.querySelector('svg')!.getBoundingClientRect().top) < 12; })).toBe(true);
  }
  for (const what of ['main .go:visible', '.site-header__nav a', '.site-footer__nav a', '.choice:visible', '.spot', '.connect']) {
    await page.locator(what).nth(1).or(page.locator(what).first()).first().hover();
    expect(strayRed(await accentCensus(page, ACCENT.dark)), what).toEqual([]);
  }
  await expect(page.locator('main a:visible').filter({ hasNot: page.locator('svg') }).and(page.locator('main a:not(.btn, .spot, .choice)'))).toHaveCount(0);
});

for (const home of ['/', '/en/']) test(`JSON-LD of ${home} parses: the skill has the address of the canonical link, the site the one of its Russian home page`, async ({ page }) => {
  await page.goto(home);
  const body = await page.locator('script[type="application/ld+json"]').textContent();
  const data = JSON.parse(body ?? '');
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  const at = (type: string) => data['@graph'].find((n: { '@type': string }) => n['@type'] === type).url;
  expect(at('SoftwareSourceCode')).toBe(canonical);
  expect(at('WebSite')).toBe(canonical!.replace(/en\/$/, ''));
  expect(body).not.toMatch(/[<>&]/);
});

test('the choice, the way and the address of «Подключить» agree after going back from /install/', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/');
  await page.locator('[data-way="claude"]').click();
  await page.locator('.site-header .connect').click();
  await expect(page).toHaveURL('/install/#way-claude');
  await page.goBack();
  // Kept by the browser or loaded anew, the page has the choice: its address carries it.
  await expect(page.locator('#choices [aria-pressed="true"]')).toHaveAttribute('data-way', 'claude');
  await expect(page.locator('.way:visible')).toHaveCount(1);
  await expect(page.locator('#way-claude')).toBeVisible();
  expect(await page.locator('.site-header .connect').evaluate((a) => (a as HTMLAnchorElement).pathname + (a as HTMLAnchorElement).hash)).toBe('/install/#way-claude');
});

test('a choice made on a computer stays when the window becomes a phone', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.locator('[data-way="chat"]').click();
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(page.locator('#choices [aria-pressed="true"]')).toHaveText('«Алиса», ГигаЧат, DeepSeek');
  await expect(page.locator('#way-chat')).toBeVisible();
});

test('the chosen one is told by its round mark alone, 20 px, a thick ring of the ink', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const pick of ['chatgpt', 'agent']) {
    await page.locator(`[data-way="${pick}"]`).click();
    await page.mouse.move(0, 0);
    const marks = await page.locator('#choices button').evaluateAll((bs) => bs.map((b) => { const [s, m] = [getComputedStyle(b), getComputedStyle(b, '::before')]; return [(b as HTMLElement).dataset.way, m.width, m.borderTopWidth, m.borderTopColor === s.color, s.fontWeight, s.borderTopWidth, s.backgroundColor]; }));
    for (const [way, size, ring, ink, weight, frame, ground] of marks) {
      expect([size, weight, frame, ground], String(way)).toEqual(['20px', '400', '0px', 'rgba(0, 0, 0, 0)']);
      expect([ring === '6px', ink], String(way)).toEqual([way === pick, way === pick]);
    }
  }
});

test('the copy button answers, and comes back to its label after two presses', async ({ page, browserName, context }) => {
  // Only Chromium lets a test read the clipboard; in WebKit the label must still answer and come back.
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.locator('[data-way="agent"]').click();
  const button = page.locator('.hero .copy.btn--primary:visible');
  await button.click();
  await button.click();
  await expect(button).toHaveText(/^(Скопировано|Не скопировалось)$/);
  if (browserName === 'chromium') {
    await expect(button).toHaveText('Скопировано');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('https://github.com/talkstream/ru-text');
  }
  await expect(button).toHaveText('Скопировать фразу', { timeout: 4000 });
});

// One red button that follows the choice. Each label says what will happen; the page of Claude has three steps, so its button leads to them.
const WAYS = [
  ['chatgpt', 'Добавить в\u00A0ChatGPT', 'https://chatgpt.com/plugins/plugins_6a6b66a0142c81918659256b4a12adba'],
  ['claude', 'Подключить к\u00A0Claude', '/install/#way-claude'],
  ['chat', 'Скопировать правила', null],
  ['agent', 'Скопировать фразу', null],
] as const;

test('the first screen of a phone (390 × 664, what Safari shows): the question, then one red button for each choice, in one place, with the action of the choice', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/');
  await expect(page.locator('#choices button')).toHaveText(['ChatGPT', 'Claude', '«Алиса», ГигаЧат, DeepSeek', 'Claude Code, Codex, Cursor']);
  await expect(page.locator('[data-way="chatgpt"]')).toHaveAttribute('aria-pressed', 'true');
  const tops = new Set<number>();
  for (const [id, label, to] of WAYS) {
    await page.locator(`[data-way="${id}"]`).click();
    await expect(page.locator('#choices [aria-pressed="true"]')).toHaveCount(1);
    await expect(page.locator(`[data-way="${id}"]`)).toHaveAttribute('aria-pressed', 'true');
    const red = page.locator('.hero .btn--primary:visible');
    await expect(red).toHaveCount(1);
    await expect(red).toHaveText(label);
    if (to) await expect(red).toHaveAttribute('href', to);
    const [box, choices] = [await red.boundingBox(), await page.locator('#choices').boundingBox()];
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(664);
    expect((choices?.y ?? 0) + (choices?.height ?? 0)).toBeLessThanOrEqual(box?.y ?? 0);
    tops.add(Math.round(box?.y ?? 0));
  }
  expect(tops.size).toBe(1);
});

test('the rules for a chat and the phrase are copied word for word', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'the clipboard permission is a Chromium one');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.locator('[data-way="chat"]').click();
  await page.locator('.hero .btn--primary:visible').click();
  await expect(page.locator('.hero .btn--primary:visible')).toHaveText('Скопировано');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(CHAT_RULES.text);
  await page.locator('[data-way="agent"]').click();
  await page.locator('.hero .btn--primary:visible').click();
  await expect(page.locator('.hero .btn--primary:visible')).toHaveText('Скопировано');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(PHRASE);
});

test('the first frame of a phone says what it is, what it costs and where it works', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/');
  const said = flat((await page.locator('.hero .sec__head, #choices').allInnerTexts()).join(' '));
  for (const re of [/вычитай/i, /уберёт из поста, письма или статьи канцелярит, штампы нейросети и ошибки и объяснит каждую правку/, /бесплатн/, /ChatGPT/, /Claude/, /«Алис[аеу]»/]) expect(said).toMatch(re);
});

test('the example: a press on a marked place shows its reason and its edit; the paragraph starts within two phone screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  expect((await page.locator('.ex__par').first().boundingBox())?.y ?? Infinity).toBeLessThanOrEqual(1688);
  const spots = page.locator('.spot');
  const notes = page.locator('.ex__notes li');
  await expect(notes).toHaveCount(await spots.count());
  await expect(notes.first()).toBeVisible();
  const top = () => page.locator('.ex__after').evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));
  const y = await top();
  for (let i = 0; i < await spots.count(); i++) {
    await spots.nth(i).click();
    await expect(page.locator('.ex__notes li:visible')).toHaveCount(1);
    await expect(notes.nth(i)).toBeVisible();
    await expect(notes.nth(i)).toContainText((await spots.nth(i).innerText()).trim());
    await expect(spots.nth(i)).toHaveAttribute('aria-current', 'true');
    // The reason is told in words, never by the number of a rule.
    expect(await notes.nth(i).innerText()).not.toMatch(/\b(AD-?|R)\d+/);
  }
  await expect(page.locator('.spot[aria-current]')).toHaveCount(1);
  // The box keeps its height, and the press does not move the page to the note's address.
  expect(await top()).toBe(y);
  expect(new URL(page.url()).hash).toBe('');
});

test('the example is the one loud thing: 28 px on a computer, 21 on a phone; the wave marks what was wrong, weight what became of it', async ({ page }) => {
  for (const [width, size] of [[1440, 28], [390, 21]] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    for (const p of await page.locator('.ex__par').all()) expect(Math.round(await p.evaluate((e) => parseFloat(getComputedStyle(e).fontSize)))).toBe(size);
  }
  for (const m of await page.locator('.ex mark').all()) expect(await m.evaluate((e) => getComputedStyle(e).textDecorationStyle)).toBe('wavy');
  const made = page.locator('.ex__after ins');
  await expect(made).toHaveText(EXAMPLE.spots.map((s) => s.to));
  for (const m of await made.all()) expect(await m.evaluate((e) => { const s = getComputedStyle(e); return [s.fontWeight, s.textDecorationLine, s.color === getComputedStyle(e.parentElement!).color]; })).toEqual(['600', 'none', true]);
});

test('every note leads to its rule: a sign on /ai-text/, a row of the table or a theme on /rules/', async ({ page }) => {
  await page.goto('/');
  const to = await page.locator('.ex__notes .go').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
  expect(to).toHaveLength(EXAMPLE.spots.length);
  for (const a of to) {
    expect(a).toMatch(/^\/(ai-text\/#ad-\d+|rules\/#(r\d+|[a-z-]+))$/);
    await page.goto(a.split('#')[0]);
    await expect(page.locator(`[id="${a.split('#')[1]}"]`), a).toHaveCount(1);
  }
});

test.describe('the first screen without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  test('the first way works, the other choices are links to their ways, no button that cannot work, every note is open', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.hero .btn--primary:visible')).toHaveCount(1);
    await expect(page.locator('.hero .btn--primary:visible')).toHaveAttribute('href', WAYS[0][2]);
    await expect(page.locator('#choices')).toBeHidden();
    const links = page.locator('.choices--links a');
    expect(await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(WAYS.map(([id]) => `/install/#way-${id}`));
    for (const l of await links.all()) await expect(l).toBeVisible();
    for (const b of await page.locator('.copy, .nav-menu__theme').all()) await expect(b).toBeHidden();
    for (const n of await page.locator('.ex__notes li').all()) await expect(n).toBeVisible();
  });
});

for (const id of ['claude', 'chat', 'agent']) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`axe and the accent with the choice «${id}», ${scheme} theme`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 900 });
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/');
      await page.locator(`[data-way="${id}"]`).click();
      await page.mouse.move(0, 0);
      await page.waitForTimeout(200);
      expect(await axe(page)).toEqual([]);
      expect(strayRed(await accentCensus(page, ACCENT[scheme]))).toEqual([]);
    });
  }
}

// The title says «Вычитай этот текст»: the text it speaks of has to be on the screen, with what the rules underline in it. What to do with a mark is
// said on the line of «Было», quieter than the name, right over the marks and before them for a screen reader too: one markup, no order set by CSS.
test('the first line of the example, with its waves, ends the first screen of a computer; what to do with a mark is said on the line of «Было», over the marks, at every width', async ({ page }) => {
  for (const [width, height] of [[1440, 900], [768, 1024], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const wave = await page.locator('.ex .spot').first().evaluate((e) => e.getClientRects()[0].bottom);
    if (width === 1440) expect(wave).toBeLessThanOrEqual(height);
    const name = page.locator('.ex h3').first();
    await expect(name).toHaveText(/^Было\s— нажмите на\sподчёркнутое, чтобы узнать почему$/);
    const words = name.locator('.hint');
    const [head, par] = [(await name.boundingBox())!, (await page.locator('.ex__par').first().boundingBox())!];
    expect(par.y - (head.y + head.height), String(width)).toBe(8);
    expect(await name.evaluate((h) => parseInt(getComputedStyle(h).fontWeight, 10) - parseInt(getComputedStyle(h.querySelector('.hint')!).fontWeight, 10))).toBeGreaterThanOrEqual(200);
    await expect(words).toHaveCount(1);
    expect(await page.locator('.sec--loud *').evaluateAll((es) => es.filter((e) => getComputedStyle(e).order !== '0').length)).toBe(0);
  }
  // The grey note begins where the capital of «Было» does.
  await page.setViewportSize({ width: 1440, height: 900 });
  const [note, title] = [(await page.locator('.ex__notes').boundingBox())!, (await page.locator('.ex h3').first().boundingBox())!];
  expect(Math.abs(note.y - (title.y + 8))).toBeLessThanOrEqual(1);
});

test('the help on the first screen is in its place: the short rules at once for whom the card does not open, the commands for whom the phrase is not enough', async ({ page, browserName, context }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const card = page.locator('#way-chatgpt');
    await expect(card.locator('details')).toHaveCount(0);
    await expect(card).toContainText(/Есть\sли карточка у\sвас, зависит от\sтарифа и\sрегиона\. Нет\s— вставьте в\sчат короткие правила, а\sпод ними свой текст\./);
    await expect(card.locator('.copy')).toHaveText('Скопировать правила');
    if (browserName === 'chromium') { await card.locator('.copy').click(); expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(CHAT_RULES.text); }
    await page.locator('[data-way="agent"]').click();
    const commands = page.locator('#way-agent details');
    await expect(commands.locator('summary')).toHaveText('Команды для Claude Code');
    await commands.locator('summary').click();
    await expect(commands.locator('.cmd')).toHaveText(['claude plugin marketplace add talkstream/ru-text\n', 'claude plugin install ru-text@ru-text']);
    // Tomorrow's chat does not know the rules either.
    await page.locator('[data-way="chat"]').click();
    await expect(page.locator('#way-chat .way__text')).toContainText(/В\sновом чате вставьте их ещё раз\./);
  }
});
