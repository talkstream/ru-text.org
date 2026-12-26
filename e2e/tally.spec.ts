// The counter on the built pages: what leaves a page, and when nothing does. The build under test is the one for showing, it has no address and lets
// nothing out; the first test holds that. For the others the two strings a release writes (src/lib/tally.ts) are put into the page on its way to the
// browser, the address on <body> and the policy of the connections; the script is the same in every build. The address itself is caught: nothing goes out.
import { test, expect, type Page } from '@playwright/test';
import { TALLY, TALLY_ADDRESS, connectSrc } from '../src/lib/tally';
import { OWN } from '../src/lib/tally-client';

type Event = Record<string, string>;
const words = TALLY as unknown as Record<string, readonly string[]>;
const fields = TALLY.events as Record<string, readonly string[]>;

/** The page as a release has it. Every event it sends lands in the list, and is one the server takes: exactly its fields, words of the contract. */
async function release(page: Page): Promise<Event[]> {
  const sent: Event[] = [];
  await page.route(`${BASE}/**`, async (route) => {
    if (route.request().resourceType() !== 'document') return route.fallback();
    const response = await route.fetch();
    const html = await response.text();
    expect(html).toContain(connectSrc());
    await route.fulfill({ response, body: html.replace('<body', `<body data-tally="${TALLY_ADDRESS}"`).replace(connectSrc(), connectSrc(TALLY_ADDRESS)) });
  });
  await page.route('https://go.ru-text.org/**', async (route) => {
    const request = route.request();
    expect([request.url(), request.method(), request.headers()['content-type']]).toEqual([TALLY_ADDRESS, 'POST', 'text/plain;charset=UTF-8']);
    const event = JSON.parse(request.postData() ?? 'null') as Event;
    expect(Object.keys(event).sort(), JSON.stringify(event)).toEqual(['event', 'page', 'language', ...fields[event.event]].sort());
    for (const [k, v] of Object.entries(event)) if (k !== 'event') expect(words[k], `${k}: ${v}`).toContain(v);
    sent.push(event);
    await route.fulfill({ status: 204 });
  });
  return sent;
}
let BASE = '';
test.beforeEach(async ({ page, baseURL, context, browserName }) => {
  BASE = baseURL!;
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-write', 'clipboard-read']);
  // A press on a link is counted and goes no further: no tab opens and no mail program is called.
  await page.addInitScript(() => addEventListener('click', (e) => { const a = (e.target as Element).closest('a'); if (a && (a.target === '_blank' || a.protocol === 'mailto:')) e.preventDefault(); }));
});
/** What a press has sent: one event, no more, after the page has had the time to send another. */
const after = async (page: Page, sent: Event[], press: () => Promise<unknown>) => {
  const before = sent.length;
  await press();
  await expect.poll(() => sent.length).toBe(before + 1);
  await page.waitForTimeout(80);
  return sent.slice(before).map(({ language: _, ...rest }) => rest);
};

for (const [language, root] of [['ru', '/'], ['en', '/en/']] as const) {
  test(`the eight events in ${language}: each press is one event, made of the words of the contract`, async ({ page }) => {
    const sent = await release(page);
    expect(await after(page, sent, () => page.goto(`${root}install/`))).toEqual([{ event: 'visit', page: 'install', source: 'direct' }]);
    for (const way of ['claude', 'chat', 'agent', 'other', 'chatgpt']) expect(await after(page, sent, () => page.locator(`[data-way="${way}"]`).click())).toEqual([{ event: 'choose', page: 'install', way }]);

    // The help of step 2 is counted when it opens and not when it shuts.
    expect(await after(page, sent, () => page.locator('#way-chatgpt summary').click())).toEqual([{ event: 'fails', page: 'install', way: 'chatgpt', reason: 'no-card' }]);
    await page.locator('#way-chatgpt summary').click();
    expect(await after(page, sent, () => page.locator('#way-chatgpt a.btn--primary').click())).toEqual([{ event: 'card', page: 'install', way: 'chatgpt' }]);
    await page.locator('[data-way="claude"]').click();
    await expect.poll(() => sent.at(-1)?.event).toBe('choose');
    expect(await after(page, sent, () => page.locator('#way-claude a.btn--primary').click())).toEqual([{ event: 'card', page: 'install', way: 'claude' }]);
    expect(await after(page, sent, () => page.locator('#way-claude .copy').click())).toEqual([{ event: 'copy', page: 'install', way: 'claude' }]);
    expect(await after(page, sent, () => page.locator('.check .copy').first().click())).toEqual([{ event: 'copy', page: 'install', way: 'none' }]);

    // The question of step 3: the answer is counted, and each opens what belongs to it.
    expect(await after(page, sent, () => page.locator('[data-answer="yes"]').click())).toEqual([{ event: 'works', page: 'install', way: 'claude' }]);
    await expect(page.locator('#next')).toBeVisible();
    expect(await after(page, sent, () => page.locator('[data-answer="no"]').click())).toEqual([{ event: 'fails', page: 'install', way: 'claude', reason: 'mismatch' }]);
    await expect(page.locator('#help details')).toHaveAttribute('open', '');
    await expect(page.locator('#next')).toBeHidden();

    await page.locator('summary:has(h3#claude-ai)').click();
    expect(await after(page, sent, () => page.locator('a[href$="/releases/latest"]').click())).toEqual([{ event: 'release', page: 'install' }]);
    await page.locator(`.site-footer a[href="${root}about/"]`).click();
    await expect(page).toHaveURL(`${root}about/`);
    await page.waitForTimeout(150);
    expect(sent.at(-1)!.event, 'the next page of the site is no visit').toBe('release');
    expect(await after(page, sent, () => page.locator('main a[href^="mailto:"]').first().click())).toEqual([{ event: 'contact', page: 'about', how: 'mail' }]);
    expect(await after(page, sent, () => page.locator('main a[href^="https://t.me/"]').first().click())).toEqual([{ event: 'contact', page: 'about', how: 'telegram' }]);

    expect(new Set(sent.map((e) => e.event))).toEqual(new Set(Object.keys(fields)));
    expect([...new Set(sent.map((e) => e.language))]).toEqual([language]);
    // Nothing is left in the browser.
    expect(await page.evaluate(() => [document.cookie, localStorage.length, sessionStorage.length])).toEqual(['', 0, 0]);
  });
}

test('a visit is counted once, at the door: from another site or from an empty tab, not at a reload, on the way back or from page to page', async ({ page }) => {
  const sent = await release(page);
  await page.goto('/how/', { referer: 'https://www.google.com/' });
  await expect.poll(() => sent).toEqual([{ event: 'visit', page: 'how', language: 'ru', source: 'google' }]);
  await page.reload();
  await page.locator('.site-header a[href="/rules/"]:visible').click();
  await expect(page.locator('h1')).toHaveText('Правила русского текста');
  await page.goBack();
  await expect(page.locator('h1')).toHaveText('Как это работает');
  await page.waitForTimeout(200);
  expect(sent).toHaveLength(1);
  await page.goto('/404.html', { referer: 'https://example.com/' });
  await expect.poll(() => sent.slice(1)).toEqual([{ event: 'visit', page: '404', language: 'ru', source: 'other' }]);
  await page.goto('/en/', { referer: 'https://t.me/' });
  await expect.poll(() => sent.slice(2)).toEqual([{ event: 'visit', page: 'home', language: 'en', source: 'telegram' }]);
});

test('a page the browser has loaded in advance is a visit when it is shown', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Document.prototype, 'prerendering', { get: () => true }));
  const sent = await release(page);
  await page.goto('/rules/');
  await page.waitForTimeout(150);
  expect(sent).toEqual([]);
  await page.evaluate(() => { for (let i = 0; i < 2; i++) document.dispatchEvent(new Event('prerenderingchange')); });
  await expect.poll(() => sent).toEqual([{ event: 'visit', page: 'rules', language: 'ru', source: 'direct' }]);
});

test('a choice made by an address is no press; the paused cabinet has no word in the contract and sends nothing', async ({ page }) => {
  const sent = await release(page);
  for (const at of ['/install/#way-agent', '/install/#copilot', '/install/#not-loaded', '/#pravila']) {
    await page.goto('about:blank');
    await page.goto(at);
    await page.waitForTimeout(100);
  }
  expect(sent.map((e) => e.event)).toEqual(['visit', 'visit', 'visit', 'visit']);
  await page.goto('about:blank');
  await page.goto('/dashboard/');
  await page.locator('main a[href^="mailto:"]').click();
  await page.waitForTimeout(200);
  expect(sent).toHaveLength(4);
});

/** Everything that is counted, pressed on one page. */
async function pressAll(page: Page) {
  await page.goto('/install/', { referer: 'https://ya.ru/' });
  await page.locator('[data-way="claude"]').click();
  await page.locator('#way-claude .copy').click();
  await page.locator('#way-claude a.btn--primary').click();
  await page.locator('[data-answer="yes"]').click();
  await page.locator('[data-answer="no"]').click();
  await page.goto('/about/', { referer: 'https://ya.ru/' });
  await page.locator('main a[href^="mailto:"]').first().click();
  await page.waitForTimeout(300);
}
for (const [name, ask] of [
  ['Do Not Track', () => Object.defineProperty(Navigator.prototype, 'doNotTrack', { get: () => '1' })],
  ['Global Privacy Control', () => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true })],
  ['the key of our own browsers', `try { localStorage.setItem('${OWN}', '1'); } catch {}`],
] as const) {
  test(`nothing is sent with ${name}`, async ({ page }) => {
    await page.addInitScript(ask as () => void);
    const sent = await release(page);
    await pressAll(page);
    expect(sent).toEqual([]);
    await expect(page.locator('body')).toHaveAttribute('data-tally', TALLY_ADDRESS); // the page is the one that speaks to everybody else
  });
}

test('a build for showing sends nothing: it has no address, and its policy lets no connection out', async ({ page }) => {
  const out: string[] = [];
  page.on('request', (r) => { if (!r.url().startsWith(BASE)) out.push(r.url()); });
  await pressAll(page);
  await expect(page.locator('body')).not.toHaveAttribute('data-tally', /./);
  expect(await blocked(page, TALLY_ADDRESS)).toBe('connect-src');
  expect(out.filter((u) => !u.startsWith(TALLY_ADDRESS))).toEqual([]);
});

/** Which rule of the page stops a connection; «let out» when none does. */
const blocked = (page: Page, to: string) => page.evaluate((to) => new Promise<string>((done) => {
  addEventListener('securitypolicyviolation', (e) => done(e.effectiveDirective), { once: true });
  fetch(to, { mode: 'no-cors', method: 'POST' }).then(() => done('let out'), () => setTimeout(() => done('failed'), 300));
}), to);
test('the policy of a release lets out the address of the counter and nothing beside it', async ({ page }) => {
  await release(page);
  await page.unroute('https://go.ru-text.org/**');
  await page.route(/^https:\/\/(go\.ru-text\.org|ru-text\.org|example\.com)\//, (route) => route.fulfill({ status: 204 }));
  await page.goto('/rules/');
  expect(await blocked(page, TALLY_ADDRESS)).toBe('let out');
  for (const other of ['https://go.ru-text.org/', 'https://go.ru-text.org/n/x', 'https://ru-text.org/n', 'https://example.com/n', `${BASE}/llms.txt`]) expect(await blocked(page, other), other).toBe('connect-src');
});
