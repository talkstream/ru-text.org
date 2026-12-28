// The integration page (/b2b/, RU): readable without JavaScript, both contacts are links, axe in both themes,
// no horizontal scroll, the accent census, the first screen of a phone, the footer order link on the home page.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { ACCENT, accentCensus, strayRed } from './census';
import { COMPANY, type Fact } from '../src/data/company';
import { colour } from './colours';

const TG = 'https://t.me/nafigator';

async function axe(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  test('the page reads, and both contacts are links', async ({ page }) => {
    await page.goto('/b2b/');
    await expect(page.locator('h1')).toBeVisible();
    const main = page.locator('a.btn.btn--primary:visible');
    // The first screen and the end of the page: the same action, never two on one screen (funnel.spec.ts).
    await expect(main).toHaveCount(2);
    for (const a of await main.all()) await expect(a).toHaveAttribute('href', TG);
    const mails = page.locator('a[href="mailto:contact@ru-text.org"]');
    expect(await mails.count()).toBeGreaterThanOrEqual(1);
    await expect(mails.first()).toBeVisible();
    await expect(page.locator('section[aria-labelledby="h-who"] dt')).toHaveCount(8);
    await expect(page.locator('section[aria-labelledby="h-how"] .fold')).toHaveCount(3);
  });
});

// Whoever has read the prices asks first whether this is for him, then how the work goes.
test('the parts of the page follow the questions of its reader, in both languages', async ({ page }) => {
  for (const path of ['/b2b/', '/en/b2b/']) {
    await page.goto(path);
    expect(await page.locator('main h2').evaluateAll((hs) => hs.map((h) => h.id)), path).toEqual(['h-who', 'h-how', 'product', 'h-deal', 'h-me', 'h-start']);
  }
});

for (const width of [390, 1440]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`axe: no A or AA violations at ${width}, ${scheme} theme`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/b2b/');
      expect(await axe(page)).toEqual([]);
    });

    test(`red only for the main action: ${width}, ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/b2b/');
      const hits = await accentCensus(page, ACCENT[scheme]);
      expect(strayRed(hits)).toEqual([]);
      expect(hits.some((h) => h.startsWith('a.btn.btn--primary '))).toBe(true);
      // On /b2b/ the order link of the footer points at the page itself: a plain link, no accent.
      expect(hits.some((h) => h.startsWith('a.order'))).toBe(false);
      await expect(page.locator('.btn--primary:visible')).toHaveCount(2);
    });
  }
}

test('axe in the dark theme chosen by the button, not by the system', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => localStorage.setItem('ru-text:theme', 'dark'));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/b2b/');
  expect(await axe(page)).toEqual([]);
});

for (const width of [375, 390, 601, 768, 1120, 1440]) {
  test(`no horizontal scroll at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/b2b/');
    const m = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
    expect(m.s).toBe(m.c);
  });
}

test('the main action is on the first screen of a phone (390 × 664, the visible area of Safari)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/b2b/');
  const box = await page.locator('a.btn--primary').first().boundingBox();
  expect(box).not.toBeNull();
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(664);
});

test('the footer: «Заказать интеграцию» leads to /b2b/ in red words without a line, since a red line is an error', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const link = page.locator('.site-footer a.order');
  await expect(link).toHaveText('Заказать интеграцию');
  await expect(link).toHaveAttribute('href', '/b2b/');
  const s = await link.evaluate((a) => ({ color: getComputedStyle(a).color, line: getComputedStyle(a).textDecorationLine }));
  expect(s).toEqual({ color: colour('light', 'accent-word'), line: 'none' });
});

test('the English page: its own title, description, canonical and hreflang, the prices and requisites of company.ts, both contacts', async ({ page }) => {
  await page.goto('/en/b2b/');
  await expect(page).toHaveTitle('ru-text for companies: setup for your style, licence, prices');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /ru-text/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://ru-text.org/en/b2b/');
  await expect(page.locator('link[rel="alternate"][hreflang="ru"]')).toHaveAttribute('href', 'https://ru-text.org/b2b/');
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', 'https://ru-text.org/en/b2b/');
  const text = (await page.locator('main').innerText()).replace(/\u00a0/g, ' ');
  for (const price of ['RUB 10,000', 'RUB 60,000', 'RUB 30,000', 'from RUB 120,000', 'from RUB 30,000']) expect(text, price).toContain(price);
  expect(text).not.toMatch(/₽|[$€£]/);
  await expect(page.locator('section[aria-labelledby="h-how"]')).toContainText('Setup: 10 working days');
  await expect(page.locator('section[aria-labelledby="h-how"]')).toContainText('I count from the day you send me your rules and sample texts');
  await expect(page.locator('main')).toContainText(COMPANY.inn.value);
  await expect(page.locator('main')).toContainText(COMPANY.ogrnip.value);
  await expect(page.locator('main a[href="https://t.me/nafigator"]').first()).toHaveText('Write on Telegram');
  await expect(page.locator('main a[href="mailto:contact@ru-text.org"]').first()).toHaveText('Write to contact@ru-text.org');
});

test('the footer order link on /b2b/ is a plain link, since it points at the page it stands on', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/b2b/');
  const link = page.locator('.site-footer a[href="/b2b/"]');
  await expect(link).toHaveText('Заказать интеграцию');
  await expect(link).not.toHaveClass(/order/);
});

test('the footer order link on the English page is a plain link too', async ({ page }) => {
  await page.goto('/en/b2b/');
  await expect(page.locator('.site-footer a[href="/en/b2b/"]')).not.toHaveClass(/order/);
});

test('the first heading of /b2b/ is set in the display size, bigger than the section headings', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/b2b/');
  const size = (sel: string) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(await size('h1')).toBeGreaterThan(await size('h2'));
});

test('the pair of hero buttons shares one width on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/b2b/');
  const boxes = await page.locator('.actions .btn').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().right)));
  expect(new Set(boxes).size).toBe(1);
});

// The address on the button is set unbroken. The line test below catches a break only when WebKit keeps the fallback face's width after the
// swap — 2 of 30 runs without the fix (review of round 3) — so the protection itself is asserted here. The button says what it does: until
// 26.12.2026 a frame with an address in it left open whether it copies the address or opens a letter.
test('the button of mail says what it does, and the address on both of them is set unbroken', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 900 });
  await page.goto('/b2b/');
  const mail = page.locator('.actions a[href^="mailto:"]');
  await expect(mail).toHaveText([/^Написать на contact@ru-text\.org$/, /^Написать на contact@ru-text\.org$/]);
  expect(await mail.locator('.nw').evaluateAll((es) => es.map((e) => [e.textContent, getComputedStyle(e).whiteSpace]))).toEqual([['contact@ru-text.org', 'nowrap'], ['contact@ru-text.org', 'nowrap']]);
});

// Signature of /b2b/ (PODPIS-B2B.md, 4.1): the mail address never breaks across lines.
for (const width of [320, 390, 768, 820, 1120, 1440]) {
  test(`b2b at ${width}: every mail address is one line`, async ({ page }) => {
    // The face arrives late on purpose: WebKit keeps the button's width from the fallback face after the swap, and the address
    // broke in 6 of 40 loads (22 of 30 with this delay) until the button got .nw. Without the delay the test only flickered.
    await page.route('**/*.woff2', async (r) => { await new Promise((res) => setTimeout(res, 400)); await r.continue(); });
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/b2b/');
    await page.evaluate(() => document.fonts.ready);
    const rects = await page.locator('main a[href^="mailto:"]').evaluateAll((links) => links.map((a) => {
      const range = document.createRange();
      range.selectNodeContents(a.querySelector('.nw') ?? a);
      return range.getClientRects().length;
    }));
    expect(rects.length).toBeGreaterThan(0);
    for (const n of rects) expect(n).toBe(1);
  });
}

// What a head of a team asks first: what it costs, how long it takes, what is in it.
for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`the price, the term and the make-up of a service are on the first screen at ${width}, with no frame round them`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/b2b/');
    await page.evaluate(() => document.fonts.ready);
    const services = page.locator('section[aria-labelledby="h-b2b"] .rows--three > div');
    await expect(services.locator('dt')).toHaveText(['Консультация', 'Настройка', 'Обучение']);
    await expect(services.locator('.rows__price')).toHaveText([/^10\s000\s₽$/, /^60\s000\s₽$/, /^30\s000\s₽$/]);
    await expect(services.locator('.rows__facts')).toHaveText([/^план за\s3\sрабочих дня$/, /^10\sрабочих дней$/, /^за\sгруппу до\s15\sчеловек$/]);
    await expect(services.nth(1)).toContainText(/С\sYandexGPT и\sГигаЧатом пока не\sработаю\./);
    // A computer shows all three, a phone the first.
    const seen = await services.evaluateAll((els, h) => els.filter((e) => e.getBoundingClientRect().bottom <= h && getComputedStyle(e).borderTopWidth === '0px').length, height);
    expect(seen).toBe(width === 1440 ? 3 : 1);
    await expect(page.locator('section[aria-labelledby="h-b2b"]')).toContainText('Договор и счёт — от ИП');
    await expect(page.locator('section[aria-labelledby="h-b2b"]')).toContainText('Все цены без НДС.');
    // What is asked before a letter is answered under the services, a phrase each: the texts, the end of the project, the licence, which begins with 3.1.
    // Nothing leads down the page for it; the whole answers stand under «Перед договором» and «Встроить в свой продукт».
    const said = page.locator('section[aria-labelledby="h-b2b"] .rows--side .tight > p');
    await expect(said).toHaveText([
      /^Тексты читает ваша модель, я\sвижу только ваши примеры\.$/,
      /^Если я\sостановлю проект, навык и\sфайл с\sвашим стилем останутся у\sвас\.$/,
      /^Свой продукт\? Навык можно встроить бесплатно, по\sлицензии MIT\. Лицензия на\sдвижок\s— от\s120\s000\s₽ в\sгод, с\sверсии\s3\.1\.$/,
    ]);
    await expect(page.locator('section[aria-labelledby="h-b2b"] .go')).toHaveCount(0);
  });
}

test('a request for texts without personal data is made once; the end of the project has its terms', async ({ page }) => {
  await page.goto('/b2b/');
  const text = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
  expect(text.match(/без персональных данных/g)).toHaveLength(1);
  for (const re of [/предупрежу за 90 дней/, /деньги за оплаченные месяцы после его отключения верну/, /Все цены без НДС/, /до 50 страниц ваших текстов/, /до 30 000 проверок в месяц/]) expect(text).toMatch(re);
});

// Step 4.6: «Встроить в свой продукт» — two ways, what is in each, and the answers for those who sign.
test('«Встроить в свой продукт»: licence, contract, models with a date, data, requisites and prices', async ({ page }) => {
  await page.goto('/b2b/');
  const block = page.locator('section[aria-labelledby="product"]');
  await expect(block.locator('h2')).toHaveText(/Встроить в\sсвой продукт/);
  expect((await page.locator('main').innerText()).replace(/\s+/g, ' ')).toMatch(/NDA/);
  await expect(block.locator('.ways2 > li')).toHaveCount(2);
  await expect(block.locator('.rows--side > div > dt')).toHaveText([/Что войдёт в\sпробный проект/, /Что войдёт в\sлицензию/]);
  // What is asked before a contract stands in a section of its own: whoever orders the setup does not read the one about a product.
  const deal = page.locator('section[aria-labelledby="h-deal"]');
  await expect(deal.locator('dt')).toHaveText([/Если я\sостановлю проект/, 'Обновления', 'Юристу', 'Техническому директору', 'Службе безопасности']);
  await expect(deal.locator('a[href="/how/#check"]')).toHaveCount(1);
  const text = `${await block.innerText()} ${await deal.innerText()}`.replace(/\s+/g, ' ');
  for (const re of [/MIT/, /бесплатн/i, /договор/, /YandexGPT/, /ГигаЧат/, /\d{1,2} декабря 2026/, /ваша модель/, /поставщик/, /ИНН/, /ОГРНИП/, /от\s?\d[\d\s]*\s?₽/, /Правила/]) expect(text).toMatch(re);
  // The server works since 27.12.2026, and the page leads to it.
  expect(text).toMatch(/К серверу можно подключиться по адресу/);
  expect((await page.locator('main').innerText()).replace(/\s+/g, ' ')).toMatch(/2 рабочих дня/);
});

test('the details of the three services open in their lines; what the setup does not cover is said at its price and not again; the author has a heading of his own', async ({ page }) => {
  await page.goto('/b2b/');
  const folds = page.locator('section[aria-labelledby="h-how"] .fold');
  await expect(folds.locator('h3')).toHaveText(['Консультация', 'Настройка', 'Обучение']);
  for (const f of await folds.all()) { await expect(f.locator('.fold__body')).toBeHidden(); await f.locator('summary').click(); await expect(f.locator('.fold__body')).toBeVisible(); }
  await expect(folds.nth(1)).toContainText(/Подписку на\sИИ-инструмент оплачиваете вы\./);
  expect((await page.locator('main').innerText()).match(/YandexGPT и\sГигаЧатом пока не\sработаю/g)).toHaveLength(1);
  await expect(page.locator('section[aria-labelledby="h-me"]')).toContainText('Учу ИИ писать по-русски');
  await expect(page.locator('section[aria-labelledby="h-start"]')).not.toContainText('Учу ИИ');
});

test('the calendar of the setup: ten working days, the tenth is red, thirty days of answers after it; its words stand beside it', async ({ page }) => {
  for (const path of ['/b2b/', '/en/b2b/']) {
    await page.goto(path);
    const days = await page.locator('main .pic-term path').evaluateAll((ps) => Object.fromEntries(ps.map((p) => [p.getAttribute('class') ?? 'ink', (p.getAttribute('d')!.match(/M/g) ?? []).length])));
    expect(days, path).toEqual({ ink: 9, 'p-line': 2, 'p-soft': 30, 'p-red': 1 });
    await expect(page.locator('main div:has(> .pic-term) dt'), path).toHaveText([/10.(рабочих дней|working days)$/, /30.(more )?(дней|days)$/]);
  }
});

test('every fact that waits for approval carries its mark, and no other does', async ({ page }) => {
  await page.goto('/b2b/');
  const waiting = Object.values(COMPANY as Record<string, Fact>).filter((f) => !f.approved);
  await expect(page.locator('main .pending')).toHaveCount(waiting.length);
  await expect(page.locator('main .pending', { hasText: 'на утверждение' })).toHaveCount(waiting.filter((f) => f.value).length);
});

for (const from of ['/about/', '/']) {
  test(`${from} leads to the integration page`, async ({ page }) => {
    await page.goto(from);
    await page.locator('main a[href^="/b2b/"]').first().click();
    await expect(page.locator('h1')).toContainText('Встрою');
    await expect(page.locator('h2#product')).toHaveCount(1);
  });
}

test('the «ru-text» of /b2b/ is never broken across lines', async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/b2b/');
    await page.evaluate(() => document.fonts.ready);
    const broken = await page.evaluate(() => {
      const out: string[] = [];
      const walker = document.createTreeWalker(document.querySelector('main') as HTMLElement, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const at = (n as Text).data.indexOf('ru-text');
        if (at < 0) continue;
        const rg = document.createRange();
        rg.setStart(n, at);
        rg.setEnd(n, at + 7);
        if ([...rg.getClientRects()].filter((x) => x.width > 0).length > 1) out.push((n as Text).data);
      }
      return out;
    });
    expect(broken, String(width)).toEqual([]);
  }
});
