import { expect, test, type Page } from '@playwright/test';

// MOCK-JUSTIFY: the server is another one, and its refusals cannot be called up at will; its answer here is one it has given (27.12.2026).
const ANSWER = {
  corrected: 'Данный отчёт\u00a0— важный. <b>Да</b>',
  findings: [
    { category: 'stopword', message: '«Данный»\u00a0— канцелярит. Можно заменить: этот, тот.', count: 1, places: [] },
    { category: 'typography', message: 'Дефис в пробелах вместо тире', count: 2, places: [] },
  ],
  findingsTotal: 3,
};
const plain = (s: string) => s.replace(/\u00a0/g, ' ');
const says = (page: Page) => page.locator('.tryout__says');
const TICKET = { ticket: 'mfx1abcd.8.AAAAAAAAAAAAAAAA.signature', bits: 8 };
const open = { 'access-control-allow-origin': '*' };
/** The texts that came, and `tickets`, how many the page has asked for. A GET is a ticket and carries nothing of the reader. */
async function serve(page: Page, reply: { status?: number; json?: object } | 'cut' | 'shut', ticket: { status?: number; json?: object } = { json: TICKET }) {
  const got = Object.assign([] as Array<{ body: string | null; headers: Record<string, string>; method: string }>, { tickets: 0 });
  await page.route('https://mcp.ru-text.org/page/check', async (route) => {
    const r = route.request();
    if (reply === 'shut') return route.fulfill({ status: 404, headers: { 'access-control-allow-origin': 'https://nobody.example' } }); // the shut route names nobody who may read it (the live address, 29.12.2026); left without the header, Playwright would add ours
    if (r.method() === 'GET') {
      got.tickets += 1;
      return route.fulfill({ status: ticket.status ?? 200, json: ticket.json ?? {}, headers: open });
    }
    got.push({ body: r.postData(), headers: await r.allHeaders(), method: r.method() });
    if (reply === 'cut') return route.abort();
    return route.fulfill({ status: reply.status ?? 200, json: reply.json ?? {}, headers: open });
  });
  return got;
}

test('the text goes out as it is, and the answer comes back as text: what was mended and what is to be judged', async ({ page }) => {
  const got = await serve(page, { json: ANSWER });
  // No cookie of that address can be there to be seen missing, so the wish itself is looked at.
  await page.addInitScript(() => {
    const real = window.fetch;
    window.fetch = (url, init) => { document.documentElement.dataset.credentials = init?.credentials; return real(url, init); };
  });
  await page.goto('/check/');
  await expect(page.locator('#result')).toBeHidden();
  await page.fill('#paragraph', 'Данный отчёт - важный. <b>Да</b>');
  await expect(page.locator('#count')).toHaveText(/^Знаков: 32 из/);
  await page.click('form.tryout button[type=submit]');
  await expect(page.locator('#result h2')).toBeFocused();
  expect(plain(await page.locator('#corrected').innerText())).toBe('Данный отчёт — важный. <b>Да</b>');
  await expect(page.locator('#advice li')).toHaveCount(1);
  expect(plain(await page.locator('#mended li').innerText())).toBe('Дефис в пробелах вместо тире. Таких мест: 2.');
  await expect(page.locator('#clean')).toBeHidden();
  await expect(page.locator('#left')).toBeHidden();
  expect(got).toHaveLength(1);
  await expect(page.locator('html')).toHaveAttribute('data-credentials', 'omit');
  expect(got[0].method).toBe('POST');
  expect(got[0].body).toMatch(/^mfx1abcd\.8\.A{16}\.signature\.\d+\nДанный отчёт - важный\. <b>Да<\/b>$/);
  expect(got[0].headers['content-type']).toMatch(/^text\/plain/);
  expect(got[0].headers).not.toHaveProperty('referer');
});

test('nothing of the reader is sent by itself, neither when the page opens nor while the text is written: a ticket is asked for when the field is touched', async ({ page }) => {
  const got = await serve(page, { json: ANSWER });
  await page.goto('/check/');
  await page.waitForTimeout(300);
  expect(got.tickets).toBe(0);
  await page.fill('#paragraph', 'Мой текст');
  await page.waitForTimeout(300);
  expect(got).toHaveLength(0);
  expect(got.tickets).toBe(1);
  await page.fill('#paragraph', '   ');
  await page.click('form.tryout button[type=submit]');
  await expect(says(page)).toHaveText('Сначала вставьте текст.');
  expect(got).toHaveLength(0);
});

for (const [name, reply, words] of [
  ['too long for the server', { status: 413, json: { error: 'long' } }, 'Текст длиннее 1 500 знаков'],
  ['the limit of the address', { status: 429, json: { error: 'limit' } }, 'На сегодня проверки закончились: их 100 в сутки с одного IP-адреса и 500 с одной сети'],
  ['a check too soon', { status: 429, json: { error: 'often' } }, 'Слишком много проверок подряд с вашего адреса или из вашей сети'],
  ['a crowd', { status: 429, json: { error: 'crowd' } }, 'Попробуйте через час'],
  ['a pass that is not taken twice', { status: 403, json: { error: 'pass' } }, 'сменился IP-адрес'],
  ['the limit of the page', { status: 429, json: { error: 'full' } }, 'закончились для всех'],
  ['a pause', { status: 503, json: { error: 'paused' } }, 'Проверка на сайте остановлена'],
  ['a busy server', { status: 503, json: { error: 'busy' } }, 'Сервер сейчас занят'],
  ['a shut route', 'shut', 'Сервер не отвечает'],
  ['an answer in another form', { json: { ok: true } }, 'Сервер сейчас занят'],
  ['no connection', 'cut', 'Сервер не отвечает'],
] as const) {
  test(`${name}: the reader hears of it, keeps his text and may press again`, async ({ page }) => {
    await serve(page, reply);
    await page.goto('/check/');
    await page.fill('#paragraph', 'Мой текст');
    // By the keyboard: Safari gives a button no focus for a click.
    await page.focus('form.tryout button[type=submit]');
    await page.keyboard.press('Enter');
    await expect.poll(async () => plain(await says(page).innerText())).toContain(words);
    await expect(page.locator('#result')).toBeHidden();
    await expect(page.locator('#paragraph')).toHaveValue('Мой текст');
    await expect(page.locator('form.tryout button[type=submit]')).toHaveAttribute('aria-disabled', 'false');
    await expect(page.locator('form.tryout button[type=submit]')).toBeFocused();
  });
}

test('an answer never stands under another text: a new check takes the old one away, whatever comes of it', async ({ page }) => {
  await serve(page, { json: ANSWER });
  await page.goto('/check/');
  await page.fill('#paragraph', 'Первый текст');
  await page.click('form.tryout button[type=submit]');
  await expect(page.locator('#result')).toBeVisible();
  await page.unroute('https://mcp.ru-text.org/page/check');
  await serve(page, 'cut');
  await page.fill('#paragraph', 'Второй текст');
  await page.click('form.tryout button[type=submit]');
  await expect(says(page)).toContainText(/Сервер не\s?отвечает/);
  await expect(page.locator('#result')).toBeHidden();
});

test('while one check runs no other begins, and the text stands still', async ({ page }) => {
  let sent = 0;
  let let_go = () => {};
  const held = new Promise<void>((go) => { let_go = go; });
  await page.route('https://mcp.ru-text.org/page/check', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: TICKET, headers: open });
    sent += 1;
    await held;
    await route.fulfill({ json: ANSWER, headers: open });
  });
  await page.goto('/check/');
  await page.click('#sample');
  await expect(says(page)).toHaveText('Проверяем…');
  await page.locator('#sample').click({ force: true });
  await page.locator('form.tryout button[type=submit]').click({ force: true });
  await expect(page.locator('#paragraph')).toHaveJSProperty('readOnly', true);
  let_go();
  await expect(page.locator('#result')).toBeVisible();
  await expect(page.locator('#paragraph')).toHaveJSProperty('readOnly', false);
  expect(sent).toBe(1);
});

test('a line that stands still is given up after twenty seconds', async ({ page }) => {
  await page.clock.install();
  await page.route('https://mcp.ru-text.org/page/check', () => {});
  await page.goto('/check/');
  await page.fill('#paragraph', 'Мой текст');
  await page.click('form.tryout button[type=submit]');
  await page.clock.runFor(19_000);
  await expect(says(page)).toHaveText('Проверяем…');
  await page.clock.runFor(2_000);
  await expect(says(page)).toContainText(/Сервер не\s?отвечает/);
});

test('an answer that breaks off half-way is a broken line, not a busy server', async ({ page }) => {
  // MOCK-JUSTIFY: a line that breaks inside a body cannot be had from a local server at will; the break is played where the browser reads the body.
  await serve(page, { json: ANSWER });
  await page.addInitScript(() => { Response.prototype.json = () => Promise.reject(new TypeError('network error')); });
  await page.goto('/check/');
  await page.fill('#paragraph', 'Мой текст');
  await page.click('form.tryout button[type=submit]');
  await expect(says(page)).toContainText(/Сервер не\s?отвечает/);
});

test('a long text is not cut and not sent: the reader is told at once', async ({ page }) => {
  const got = await serve(page, { json: ANSWER });
  await page.goto('/check/');
  await page.fill('#paragraph', 'Короткий');
  await page.click('form.tryout button[type=submit]');
  await expect(page.locator('#result')).toBeVisible();
  await page.fill('#paragraph', 'а'.repeat(2_500));
  await expect(page.locator('#paragraph')).toHaveJSProperty('value', 'а'.repeat(2_500));
  expect(plain(await says(page).innerText())).toContain('Текст длиннее 1 500 знаков');
  await expect(page.locator('#result')).toBeHidden();
  await page.click('form.tryout button[type=submit]');
  await expect(page.locator('#result')).toBeHidden();
  expect(got).toHaveLength(1);
  await page.fill('#paragraph', 'а'.repeat(1_500));
  await expect(says(page)).toBeEmpty();
  await page.click('form.tryout button[type=submit]');
  await expect(page.locator('#result')).toBeVisible();
});

test('the example never takes the place of a text of his own', async ({ page }) => {
  await page.goto('/check/');
  await expect(page.locator('#sample')).toBeVisible();
  await page.fill('#paragraph', 'Мой текст');
  await expect(page.locator('#sample')).toBeHidden();
  await page.fill('#paragraph', '');
  await expect(page.locator('#sample')).toBeVisible();
});

test('a clean text and an answer that did not fit say so', async ({ page }) => {
  await serve(page, { json: { corrected: 'Кот спит.', findings: [], findingsTotal: 0 } });
  await page.goto('/check/');
  await page.fill('#paragraph', 'Кот спит.');
  await page.click('form.tryout button[type=submit]');
  await expect(page.locator('#clean')).toBeVisible();
  await page.unroute('https://mcp.ru-text.org/page/check');
  await serve(page, { json: { ...ANSWER, left: 4 } });
  await page.fill('#paragraph', '');
  await page.click('#sample');
  await expect(page.locator('#left')).toHaveText(/^Показаны не.все замечания, ещё 4\. Проверьте текст по.частям\.$/);
  await expect(page.locator('#clean')).toBeHidden();
});

test('without JavaScript the page says what it needs', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/check/');
  await expect(page.locator('noscript')).toHaveCount(1);
  expect(plain(await page.locator('main').innerText())).toContain('Для проверки нужен JavaScript');
  await context.close();
});

test('a pass that is not taken is made anew, once, and the reader does not hear of it', async ({ page }) => {
  let posts = 0;
  let tickets = 0;
  await page.route('https://mcp.ru-text.org/page/check', (route) => {
    if (route.request().method() === 'GET') { tickets += 1; return route.fulfill({ json: TICKET, headers: open }); }
    posts += 1;
    return posts === 1 ? route.fulfill({ status: 403, json: { error: 'pass' }, headers: open }) : route.fulfill({ json: ANSWER, headers: open });
  });
  await page.goto('/check/');
  await page.fill('#paragraph', 'Мой текст');
  await page.click('form.tryout button[type=submit]');
  await expect(page.locator('#result')).toBeVisible();
  expect([posts, tickets]).toEqual([2, 2]);
});

test('a refusal of a ticket is not asked for again at every letter', async ({ page }) => {
  const got = await serve(page, { json: ANSWER }, { status: 503, json: { error: 'paused' } });
  await page.goto('/check/');
  await page.locator('#paragraph').pressSequentially('Мой текст, буква за буквой');
  expect(got.tickets).toBe(1);
});

test('a route that gives no ticket gets no text either, and the reader hears why', async ({ page }) => {
  const got = await serve(page, { json: ANSWER }, { status: 503, json: { error: 'paused' } });
  await page.goto('/check/');
  await page.fill('#paragraph', 'Мой текст');
  await page.click('form.tryout button[type=submit]');
  await expect.poll(async () => plain(await says(page).innerText())).toContain('Проверка на сайте остановлена');
  expect(got).toHaveLength(0);
});
