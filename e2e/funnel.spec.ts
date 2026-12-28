// The neck of the funnel: one button in the header of every page, one red button on a screen,
// one place to choose where you write, and every old address still opening what it named. Seven properties, in this order:
//   1 the button is there on every page and at every depth;  2 one red at a time, and never in the header;  3 a calm first screen;
//   4 one set of choices with one wording;  5 the choice travels;  6 the steps fit the screen;  7 addresses and focus stay in sight.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { ACCENT, ENDS, accentCensus, strayRed } from './census';
import { INSTALL_ANCHORS } from '../src/lib/anchors';
import { CHAT_RULES } from '../src/data/chat-rules';
import { ASK, PHRASE } from '../src/lib/copy';
import { RELEASE } from '../src/data/install-checks';
import { colour } from './colours';

const RU = ['', 'install/', 'how/', 'rules/', 'ai-text/', 'russia/', 'about/', 'roadmap/', 'new/', 'changelog/', 'privacy/', 'terms/', 'security/', 'support/', 'b2b/'];
const ALL = [...RU, ...RU.map((p) => `en/${p}`)];
const CTA = '.site-header a.connect';
const CHOICES = ['ChatGPT', 'Claude', '«Алиса», ГигаЧат, DeepSeek', 'Claude Code, Codex, Cursor'];
const WAYS = ['chatgpt', 'claude', 'chat', 'agent'] as const;
/** The fifth answer: a ring on /install/, on the home page a link that leads to it. */
const OTHER = 'Другая программа';
/** The same block in both languages. */
const WORDS = {
  ru: { choices: CHOICES, other: OTHER, ask: 'Где вы пишете?', steps: ['1. Где вы пишете?', '2. Добавьте правила', '3. Проверьте'], add: 'Добавить в ChatGPT', failed: 'Карточка не открылась или нет «+»', reply: ['Ответ сошёлся?', 'Да', 'Нет'] },
  en: { choices: ['ChatGPT', 'Claude', 'Alice, GigaChat, DeepSeek', 'Claude Code, Codex, Cursor'], other: 'Another program', ask: 'Where do you write?', steps: ['1. Where do you write?', '2. Add the rules', '3. Check that it works'], add: 'Add to ChatGPT', failed: 'The card did not open, or there is no “+”', reply: ['Does it match?', 'Yes', 'No'] },
} as const;
const go = async (page: Page, path: string) => { await page.goto(`/${path}`); await page.evaluate(() => document.fonts.ready); };

// ---------- 1. The button ----------
for (const width of [320, 344, 360, 375, 390, 601, 768, 1120, 1440]) {
  test(`1. «Подключить» closes the header of every page at ${width}: at the top, in the middle and at the bottom`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const path of ALL) {
      await go(page, path);
      const en = path.startsWith('en/');
      const cta = page.locator(CTA);
      await expect(cta, path).toHaveCount(1);
      await expect(cta, path).toHaveText(en ? 'Install ru-text' : 'Подключить ru-text');
      // Where the row is narrow the first word is enough: the mark beside it says the rest.
      expect(await cta.evaluate((a) => (a as HTMLElement).innerText.replace(/\s/g, ' ')), path).toBe(width < 1024 ? (en ? 'Install' : 'Подключить') : en ? 'Install ru-text' : 'Подключить ru-text');
      // On /install/ itself the link carries the choice: a plain one would only load the same page again.
      expect(await cta.evaluate((a) => (a as HTMLAnchorElement).pathname + (a as HTMLAnchorElement).hash), path).toBe(`${en ? '/en' : ''}/install/${/^(en\/)?install\/$/.test(path) ? '#way-chatgpt' : ''}`);
      const seen = await page.evaluate(async (sel) => {
        const out: Record<string, number | boolean>[] = [];
        const end = document.documentElement.scrollHeight - innerHeight;
        for (const y of [0, Math.round(end / 2), end]) {
          scrollTo(0, y);
          await new Promise((r) => requestAnimationFrame(r));
          const b = document.querySelector(sel)!.getBoundingClientRect();
          const row = document.querySelector('.site-header__row')!.getBoundingClientRect();
          const last = [...document.querySelectorAll('.site-header a, .site-header button, .site-header summary')].filter((e) => e.getClientRects().length && !e.closest('.nav-menu__list')).at(-1);
          out.push({ off: Math.abs(b.right - row.right), top: b.top, bottom: b.bottom, height: b.height, bar: document.querySelector('.site-header')!.getBoundingClientRect().height, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, last: last === document.querySelector(sel) });
        }
        return out;
      }, CTA);
      for (const s of seen) {
        expect(s.off, `/${path} the right edge`).toBeLessThanOrEqual(1);
        expect(s.top, `/${path} in sight`).toBeGreaterThanOrEqual(0);
        expect(s.bottom, `/${path} in sight`).toBeLessThanOrEqual(81);
        expect(s.height, `/${path} the height`).toBe(48);
        expect(s.bar, `/${path} the bar with its rule`).toBe(width <= 600 ? 65 : 81);
        expect(s.over, `/${path} no horizontal scroll`).toBe(0);
        expect(s.last, `/${path} nothing stands after it`).toBe(true);
      }
    }
  });
}

test('1. a low window keeps the page for the text: the header scrolls away under 480 px of height', async ({ page }) => {
  for (const [height, sticks] of [[479, false], [480, true]] as const) {
    await page.setViewportSize({ width: 844, height });
    await go(page, 'how/');
    await page.evaluate(() => scrollTo(0, 2000));
    expect((await page.locator('.site-header').boundingBox())!.y >= 0, String(height)).toBe(sticks);
  }
});

test('1. on /install/ the button says where the visitor is, in both languages', async ({ page }) => {
  for (const path of ['install/', 'en/install/']) {
    await go(page, path);
    await expect(page.locator(CTA)).toHaveAttribute('aria-current', 'page');
  }
  await go(page, '');
  await expect(page.locator(CTA)).not.toHaveAttribute('aria-current', /./);
});

// ---------- 2. One red at a time ----------
for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`2. never two red buttons on a screen at ${width}, ${scheme} theme, and the button of the header is an ink frame everywhere, at every depth`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      const looks = new Set<string>();
      for (const path of [...RU, 'en/', 'en/install/', 'en/b2b/', '404.html']) {
        await go(page, path);
        const steps = await page.evaluate(async (accent) => {
          const head = document.querySelector('.site-header')!;
          const end = document.documentElement.scrollHeight - innerHeight;
          const out: { y: number; red: number; look: string }[] = [];
          for (let y = 0; ; y = Math.min(y + innerHeight / 2, end)) {
            scrollTo(0, y);
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30))));
            const bar = head.getBoundingClientRect().bottom;
            const red = [...document.querySelectorAll<HTMLElement>('a, button')].filter((e) => { const r = e.getBoundingClientRect(); return e.getClientRects().length && accent.includes(getComputedStyle(e).backgroundColor) && (head.contains(e) || (r.bottom > bar && r.top < innerHeight)); });
            const s = getComputedStyle(document.querySelector('.site-header a.connect')!);
            out.push({ y: Math.round(y), red: red.length, look: [s.backgroundColor, s.borderTopWidth, s.borderTopColor === s.color, s.color, s.fontWeight].join(' ') });
            if (y >= end) return out;
          }
        }, ACCENT[scheme]);
        for (const s of steps) { expect(s.red, `/${path} at ${s.y}`).toBeLessThanOrEqual(1); looks.add(s.look); }
      }
      expect([...looks]).toEqual([`rgba(0, 0, 0, 0) 1px ${scheme === 'light'} ${colour(scheme, 'head')} ${scheme === 'light' ? 600 : 565}`]);
    });
  }
}

// ---------- 3. The first screen ----------
// An action is a link or a button a visitor sees, the header included: 14 and 7 until 25.12.2026, when a sentence about the tariff, the region and
// the version, each with its link, went to /install/. A phone gained the way out under the button, which was below its first screen. The first line of the
// example ends the screen of a computer: its marks are a text to look at, the attention budget counts them (attention.spec.ts).
for (const [width, height, most] of [[1440, 900, 11], [390, 844, 8]] as const) {
  test(`3. the first screen of the home page holds at most ${most} actions at ${width}, one of them red`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: 'light' });
    await go(page, '');
    const seen = await page.evaluate((accent) => {
      const all = [...document.querySelectorAll<HTMLElement>('a[href], button')].filter((e) => {
        const r = e.getBoundingClientRect();
        return e.checkVisibility({ visibilityProperty: true }) && !e.closest('details:not([open]) > :not(summary)') && !e.matches('.skip') && !e.closest('.ex') && r.width > 1 && (r.top + r.bottom) / 2 < innerHeight && r.bottom > 0;
      });
      return { names: all.map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim()), red: all.filter((e) => accent.includes(getComputedStyle(e).backgroundColor)).length };
    }, ACCENT.light);
    expect(seen.names.length, seen.names.join(' · ')).toBeLessThanOrEqual(most);
    expect(seen.red).toBe(1);
  });
}

// ---------- 4. One set of choices ----------
test('4. «Где вы пишете?» stands on the home page and on /install/ only, with the same four answers in one order; /install/ has the fifth, «Другая программа»', async ({ page }) => {
  for (const path of ALL) {
    await go(page, path);
    const w = WORDS[path.startsWith('en/') ? 'en' : 'ru'];
    const steps = path.endsWith('install/');
    const here = steps || ['', 'en/'].includes(path);
    await expect(page.locator('main [role="group"]'), `/${path}`).toHaveCount(steps ? 2 : here ? 1 : 0); // the third step asks too
    await expect(page.locator('main select, main .picker'), `/${path}`).toHaveCount(0);
    if (!here) continue;
    await expect(page.locator('#choices button'), `/${path}`).toHaveText(steps ? [...w.choices, w.other] : [...w.choices]);
    // The home page asks and gives a button; the three numbered steps are on /install/.
    expect(await page.locator('.start .title:visible').allInnerTexts(), `/${path}`).toEqual(steps ? w.steps : [w.ask]);
    // What leads away is the red button, on the home page the way to the fifth answer too; the help is a line that opens at its step.
    const texts = (sel: string) => page.locator(sel).evaluateAll((es) => es.map((e) => (e as HTMLElement).innerText.replace(/\s/g, ' ').trim()));
    expect(await texts('.start a:visible'), `/${path}`).toEqual(steps ? [w.add] : [w.add, w.other]);
    // On the home page the help stands open: a button with the short rules, under the red one.
    expect(await texts('.start summary:visible'), `/${path}`).toEqual(steps ? [w.failed] : []);
    expect(await texts('.reply__ask:visible > *'), `/${path}`).toEqual(steps ? w.reply : []);
  }
});

test('4. /install/ is called by the word of the button and says that it is free; the home page says so beside the choices', async ({ page }) => {
  await go(page, 'install/');
  await expect(page.locator('h1')).toHaveText('Подключить ru-text');
  await expect(page.locator('main .sec__head .lead').first()).toContainText('Бесплатно');
  await expect(page).toHaveTitle(/^Подключить ru-text/);
  // The step that names what to press does not repeat the word of the button above it.
  expect(((await page.locator('main .sec').first().innerText()).match(/подключ/gi) ?? []).length).toBeLessThanOrEqual(1);
  await go(page, '');
  await expect(page.locator('h1')).toHaveText('«Вычитай этот текст»');
  await expect(page.locator('.hero .sec__head')).toContainText('Правила бесплатные');
});

// ---------- 5. The choice travels ----------
test('5. the choice is the reader’s: nothing on either page makes it for him, whatever he opens or presses beside the rings', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of ['', 'install/']) {
    await go(page, path);
    // A link that would press another ring of this very page.
    expect(await page.locator('main a').evaluateAll((as) => (as as HTMLAnchorElement[]).filter((a) => !a.matches('.choice') && a.pathname === location.pathname && a.hash.startsWith('#way-')).map((a) => a.textContent)), path).toEqual([]);
    for (const way of ['chatgpt', 'claude', 'agent']) {
      await page.locator(`[data-way="${way}"]`).click();
      for (const line of await page.locator('.start summary:visible').all()) await line.click();
      for (const b of await page.locator('.start .copy:visible').all()) await b.click();
      await expect(page.locator('#choices [aria-pressed="true"]'), `/${path} ${way}`).toHaveAttribute('data-way', way);
      await expect(page.locator(`#way-${way}`), `/${path} ${way}`).toBeVisible();
    }
  }
});

for (const width of [390, 1440]) {
  test(`5. «Другая программа» of the home page leads to the fifth ring, pressed, with its nine programs and «Другой чат», at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const way of WAYS) {
      await go(page, '');
      await page.locator(`[data-way="${way}"]`).click();
      await page.locator(`#way-${way} .go`, { hasText: OTHER }).click();
      await expect(page).toHaveURL('/install/#way-other');
      await expect(page.locator('#choices [aria-pressed="true"]')).toHaveText([OTHER]);
      expect(await page.evaluate(() => scrollY)).toBe(0);
    }
    const names = page.locator('#way-other .fold__name:visible');
    await expect(names).toHaveText(['GitHub Copilot', 'Gemini CLI', 'Google Antigravity', 'Windsurf (Devin Desktop)', 'Continue.dev', 'Cline', 'JetBrains Junie', 'OpenClaw', 'Notion', 'Другой чат']);
    await expect(page.locator('main details[open]')).toHaveCount(0);
    await expect(page.locator(CTA)).toHaveAttribute('href', /#way-other$/);
  });
}

for (const width of [390, 1440]) {
  test(`5. the choice of the home page is made on /install/ too, from both buttons «Подключить», at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const [i, way] of WAYS.entries()) {
      for (const button of [CTA, 'main .end a.btn--primary']) {
        await go(page, '');
        await page.locator(`[data-way="${way}"]`).click();
        await page.locator(button).click();
        await expect(page).toHaveURL(`/install/#way-${way}`);
        await expect(page.locator('#choices [aria-pressed="true"]')).toHaveText([CHOICES[i]]);
        await expect(page.locator(`#way-${way}`)).toBeVisible();
        await expect(page.locator('main .btn--primary:visible')).toHaveCount(1);
        // The page opens at its beginning: the heading and the question are read before the step.
        expect(await page.evaluate(() => scrollY)).toBe(0);
      }
    }
  });
}

test('5. on /install/ the button of the header leads back to step 1 and keeps the choice', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await go(page, 'install/#way-claude');
  await page.locator('[data-way="agent"]').click();
  for (const press of ['first', 'second']) { // the second press does not change the address, and leads back all the same
    await page.evaluate(() => scrollTo(0, 1500));
    await page.locator(CTA).click();
    await expect.poll(() => page.evaluate(() => scrollY), press).toBe(0);
    await expect(page.locator('#choices [aria-pressed="true"]'), press).toHaveText([CHOICES[3]]);
    await expect(page.locator('#choices [aria-pressed="true"]'), press).toBeFocused();
    await page.locator('h3#cursor').click();
  }
});

// ---------- 6. The steps fit ----------
// The list of the fifth answer is ten lines: its reader looks for the name of his program, and the third step stands under it.
test('6. at 1440 × 900 the third step of /install/ ends on the first screen, whichever of the four programs is chosen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await go(page, 'install/');
  for (const way of WAYS) {
    await page.locator(`[data-way="${way}"]`).click();
    // The request and its right answer; the advice for the case when it did not come may stand under the fold.
    const box = await page.locator('.check:visible p').first().boundingBox();
    expect(box!.y + box!.height, way).toBeLessThanOrEqual(900);
  }
});

for (const path of ['', 'install/']) {
  test(`6. at 390 the red button of /${path} is on the first screen of Safari, in one place whatever the choice`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    await go(page, path);
    const tops = new Set<number>();
    for (const way of WAYS) {
      await page.locator(`[data-way="${way}"]`).click();
      // In the settings of Claude something comes before the button: there the screen shows what to do first.
      const before = path === 'install/' && way === 'claude';
      const box = await page.locator(before ? '#way-claude > p' : 'main .btn--primary:visible').first().boundingBox();
      expect(box!.y + (before ? 0 : box!.height), way).toBeLessThanOrEqual(664);
      if (!before) tops.add(Math.round(box!.y));
    }
    expect([...tops]).toHaveLength(1);
  });
}

// ---------- 7. Addresses and focus ----------
const place = (page: Page, sel: string) => page.locator(sel).evaluate((e) => {
  const r = e.getBoundingClientRect();
  const bar = document.querySelector('.site-header')!.getBoundingClientRect().bottom;
  return { under: r.top < bar - 0.5, below: r.top > innerHeight };
});

for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`7. every old address of /install/ opens what it names and stands clear of the header, at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const NINE: string[] = INSTALL_ANCHORS.filter((id) => !['claude-code', 'claude-ai', 'chatgpt', 'cursor'].includes(id));
    for (const id of [...INSTALL_ANCHORS, 'one-command', 'copy', 'update', 'off', 'not-loaded']) {
      await page.goto('/privacy/'); // from another page: a full load, not a jump inside the page
      await go(page, `install/#${id}`);
      await expect(page.locator(id === 'not-loaded' ? '#not-loaded details' : `details:has(summary #${id})`), id).toHaveAttribute('open', '');
      expect(await page.locator('main details[open]').count(), `${id} opens one line`).toBe(1);
      expect(await place(page, `#${id}`), id).toEqual({ under: false, below: false });
      // The nine live under the fifth answer: their address presses it, the other addresses leave the first.
      await expect(page.locator('#choices [aria-pressed="true"]'), id).toHaveAttribute('data-way', NINE.includes(id) ? 'other' : 'chatgpt');
    }
    // #checked told how each program had been checked; since 26.12.2026 it leads to the programs.
    for (const id of ['check', 'platforms', 'h-platforms', 'checked', 'h-install', 'h-chosen', 'reference', 'h-reference']) {
      await page.goto('/privacy/');
      await go(page, `install/#${id}`);
      expect(await place(page, `#${id}`), id).toEqual({ under: false, below: false });
      if (['platforms', 'checked'].includes(id)) await expect(page.locator('h3#copilot'), id).toBeVisible();
    }
  });

  test(`7. /#pravila shows the rules for a chat with their button, /#ustanovka the way to the installation, at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of ['', 'install/']) {
      await page.goto('/privacy/');
      await go(page, `${path}#pravila`);
      await expect(page.locator('#choices [aria-pressed="true"]')).toHaveText([CHOICES[2]]);
      await expect(page.locator('#chat-rules')).toBeVisible();
      await expect(page.locator('main .btn--primary:visible').first()).toHaveText('Скопировать правила');
      expect(await place(page, '#pravila'), path).toEqual({ under: false, below: false });
      expect(await place(page, '#way-chat .btn--primary'), path).toEqual({ under: false, below: false });
    }
    await page.goto('/privacy/');
    await go(page, '#ustanovka');
    expect(await place(page, '#ustanovka')).toEqual({ under: false, below: false });
    await expect(page.locator('section:has(#ustanovka) a.btn--primary')).toHaveAttribute('href', /^\/install\//);
  });

  test(`7. an address is answered once: after /#pravila a press on something else keeps the reader where he is, at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await go(page, '#pravila');
    await page.locator('[data-way="chatgpt"]').click();
    const spot = page.locator('.spot').nth(2);
    await spot.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const y = await page.evaluate(() => scrollY);
    await spot.click();
    await expect(spot).toHaveAttribute('aria-current', 'true');
    await page.evaluate(() => new Promise((r) => setTimeout(r, 100)));
    expect(await page.evaluate(() => scrollY)).toBe(y);
    await expect(page.locator('#choices [aria-pressed="true"]')).toHaveText([CHOICES[0]]);
  });

  test(`7. every address inside the site lands clear of the header, at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const to = new Set<string>();
    for (const path of ALL) {
      await page.goto(`/${path}`);
      for (const h of await page.locator('a[href*="#"]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).pathname + (a as HTMLAnchorElement).hash).filter((h, i) => (as[i] as HTMLAnchorElement).origin === location.origin))) if (!/#(main|way-)/.test(h) && h.includes('#')) to.add(h);
    }
    expect(to.size).toBeGreaterThan(20);
    for (const h of to) {
      await page.goto('/404.html');
      await go(page, h.slice(1));
      expect(await place(page, `[id="${h.split('#')[1]}"]`), h).toEqual({ under: false, below: false });
    }
  });
}

test('7. nothing on the site leads to the two places that are gone', async ({ page }) => {
  for (const path of ALL) {
    await page.goto(`/${path}`);
    await expect(page.locator('a[href$="#ustanovka"], a[href$="#pravila"]'), `/${path}`).toHaveCount(0);
  }
});

for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`7. walking a page backwards with the keyboard, no focused element hides under the header, at ${width}`, async ({ page, browserName }) => {
    await page.setViewportSize({ width, height });
    // Safari leaves links out of the Tab order unless Option is held.
    const back = browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab';
    for (const path of ['', 'install/', 'how/', 'rules/']) {
      await go(page, path);
      await page.locator('.site-footer a').last().focus();
      let seen = 0;
      for (let i = 0; i < 220; i++) {
        await page.keyboard.press(back);
        const at = await page.evaluate(() => {
          const e = document.activeElement as HTMLElement;
          if (!e || e === document.body) return { zone: 'none', hidden: false, name: '' };
          const r = e.getBoundingClientRect();
          const bar = document.querySelector('.site-header')!.getBoundingClientRect().bottom;
          return { zone: e.closest('.site-header') ? 'header' : e.closest('main') ? 'main' : 'footer', hidden: r.bottom <= bar + 0.5 || r.top >= innerHeight, name: e.innerText?.slice(0, 40) };
        });
        if (at.zone === 'header' || at.zone === 'none') break;
        if (at.zone === 'main') { seen++; expect(at.hidden, `/${path}: ${at.name}`).toBe(false); }
      }
      expect(seen, `/${path}`).toBeGreaterThan(5);
    }
  });
}

// ---------- The ways themselves ----------
test('the card of ChatGPT and the page of Claude open in a new tab: the steps stay in sight', async ({ page }) => {
  const CARD = 'https://chatgpt.com/plugins/plugins_6a6b66a0142c81918659256b4a12adba';
  const red = page.locator('main .btn--primary:visible').first();
  for (const path of ['', 'install/']) {
    await go(page, path);
    await expect(red).toHaveText('Добавить в ChatGPT');
    await expect(red).toHaveAttribute('href', CARD);
    await expect(red).toHaveAttribute('target', '_blank');
    await expect(red).toHaveAttribute('rel', /noopener/);
    await expect(page.locator('#way-chatgpt')).toContainText(/нажмите «\+»/i);
    // Whoever comes back from the other tab starts a new chat: an open one does not see the rules.
    expect((await page.locator('#way-chatgpt').textContent())!.replace(/\s+/g, ' ')).toMatch(/нов(ом чате|ый чат)/);
  }
  // The home page has one sentence for each way; the terms and the three steps in the settings of Claude stand on /install/.
  await go(page, '');
  await page.locator('[data-way="claude"]').click();
  await expect(red).toHaveAttribute('href', '/install/#way-claude');
  await go(page, 'install/#way-claude');
  await expect(red).toHaveText('Открыть плагины Claude');
  await expect(red).toHaveAttribute('href', 'https://claude.ai/customize/plugins');
  await expect(red).toHaveAttribute('target', '_blank');
  for (const way of ['chatgpt', 'claude']) await expect(page.locator(`#way-${way}`)).toContainText(/в\sновой вкладке/i);
  await expect(page.locator('#way-chatgpt')).toContainText(/зависит от\sтарифа и\sрегиона/);
  expect((await page.locator('#way-claude').textContent())!.replace(/\s+/g, ' ')).toMatch(/новый чат/);
  // Three things in the order of the hands: what is switched on, the address copied, the page opened; no count stands inside the count of the page.
  await expect(page.locator('#way-claude li')).toHaveCount(0);
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const tops = await page.locator('#way-claude > p, #way-claude .copy, #way-claude .btn--primary').evaluateAll((es) => es.map((e) => { const r = e.getBoundingClientRect(); return [r.top, r.bottom]; }));
    expect(tops, String(width)).toHaveLength(3);
    for (const i of [1, 2]) expect(tops[i][0], String(width)).toBeGreaterThan(tops[i - 1][1]);
  }
  await expect(page.locator('#way-claude .way__row').first()).toContainText('talkstream/ru-text');
  // The switch is called by its name, the one of today and the one of the new settings (support.claude.com, 12512180).
  for (const name of ['«Code execution and file creation»', '«Create and edit files»']) await expect(page.locator('#way-claude')).toContainText(name);
});

test('each way copies its own text, word for word', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'the clipboard permission is a Chromium one');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const copied = async (label: string) => {
    const b = page.locator(`.start .copy:visible[data-label="${label}"]`);
    await b.click();
    await expect(page.locator('.start .copy:visible', { hasText: 'Скопировано' })).toHaveCount(1);
    const text = await page.evaluate(() => navigator.clipboard.readText());
    await expect(b).toHaveText(label, { timeout: 4000 });
    return text;
  };
  await go(page, 'install/');
  expect(await copied('Скопировать просьбу')).toBe(ASK);
  await page.locator('[data-way="claude"]').click();
  expect(await copied('Скопировать адрес')).toBe('talkstream/ru-text');
  await page.locator('[data-way="chat"]').click();
  expect(await copied('Скопировать правила')).toBe(CHAT_RULES.text);
  await page.locator('[data-way="agent"]').click();
  expect(await copied('Скопировать фразу')).toBe(PHRASE);
  expect(await copied('Скопировать команды')).toBe('claude plugin marketplace add talkstream/ru-text\nclaude plugin install ru-text@ru-text');
});

test('the third step of a chat says what will come and promises no rule number; the others are a check and name R21', async ({ page }) => {
  await go(page, 'install/');
  for (const way of [...WAYS, 'other']) {
    await page.locator(`[data-way="${way}"]`).click();
    await expect(page.locator('.check:visible')).toHaveCount(1);
    expect(await page.locator('#check').evaluate((h) => (h as HTMLElement).innerText), way).toBe(way === 'chat' ? '3. Что придёт' : '3. Проверьте');
    if (way === 'chat') { await expect(page.locator('.check:visible')).toContainText(/что было, что стало и\sпочему/); await expect(page.locator('.check:visible')).not.toContainText('R21'); }
    else await expect(page.locator('.check:visible')).toContainText('R21');
  }
});

test('the way of an agent shows the phrase, the commands and how to pin a version, all three on the first screen; the day of the data is in the line of Claude Code', async ({ page }) => {
  for (const [width, height] of [[1440, 900], [390, 844]] as const) for (const path of ['install/', 'en/install/']) {
    await page.setViewportSize({ width, height });
    await go(page, `${path}#way-agent`);
    expect((await page.locator('#way-agent').innerText()).replace(/\s+/g, ' ')).toMatch(/Установи навык/);
    // The whole of both, not their first line; the number is the one of the release the site is built from.
    for (const at of [page.locator('#commands .cmd', { hasText: 'claude plugin install ru-text@ru-text' }), page.locator('#way-agent .label', { hasText: `talkstream/ru-text#v${RELEASE}` })]) {
      const box = (await at.boundingBox())!;
      expect(box.y + box.height, `/${path} at ${width}: ${await at.innerText()}`).toBeLessThanOrEqual(height);
    }
  }
  await go(page, 'install/#claude-code');
  await expect(page.locator('.fold:has(h3#claude-code)')).toContainText(/25\sдекабря\s2026/);
});

test('the pages that explain, and /security/, end with «Подключить ru-text»; /security/ begins with where the text goes', async ({ page }) => {
  for (const path of ENDS) {
    await go(page, path);
    const last = page.locator('main > :last-child .btn--primary');
    await expect(last, path).toHaveText('Подключить ru-text');
    await expect(last, path).toHaveAttribute('href', '/install/');
  }
  await go(page, 'security/');
  await expect(page.locator('main h2').first()).toHaveText('Куда уходит ваш текст');
});

// ---------- Without JavaScript ----------
test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  test('the header is a calm link, the first way works, every other choice is a link to its way, which the address opens', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    expect(ACCENT.light).not.toContain(await page.locator(CTA).evaluate((e) => getComputedStyle(e).backgroundColor));
    await expect(page.locator('main .btn--primary:visible').first()).toHaveText('Добавить в ChatGPT');
    const links = page.locator('.choices--links a');
    await expect(links).toHaveText(CHOICES);
    expect(await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(WAYS.map((w) => `/install/#way-${w}`));
    for (const way of [...WAYS, 'other']) {
      await page.goto(way === 'other' ? '/install/' : '/');
      await page.locator(`.choices--links a[href$="#way-${way}"]`).click();
      await expect(page.locator('.way:visible')).toHaveCount(1);
      await expect(page.locator(`#way-${way}`)).toBeVisible();
      await expect(page.locator('.check:visible')).toHaveCount(1);
      expect((await page.locator('.check:visible').innerText()).includes('R21'), way).toBe(way !== 'chat');
      expect(await page.locator('#check').evaluate((h) => (h as HTMLElement).innerText), way).toBe(way === 'chat' ? '3. Что придёт' : '3. Проверьте');
      expect(await page.evaluate(() => scrollY), way).toBe(0);
    }
  });

  test('the help opens by a tap: the rules themselves stand where no button can copy them, the case of every program is told', async ({ page }) => {
    await page.goto('/install/');
    await page.locator('#way-chatgpt summary').click();
    await expect(page.locator('#way-chatgpt .nojs')).toContainText('Ты редактор русского текста');
    await expect(page.locator('#way-chatgpt .copy')).toBeHidden();
    await page.locator('.check summary').click();
    for (const re of [/В\sChatGPT откройте новый чат, наберите «@»/, /В\sClaude откройте новый чат, наберите «\/»/, /Агент подхватывает навыки/]) await expect(page.locator('.check .fold__body').getByText(re)).toBeVisible();
    await page.goto('/install/#copilot'); // the address of a program shows the list it stands in, with the ring at the fifth answer
    await expect(page.locator('#way-other')).toBeVisible();
    await expect(page.locator('.way:visible')).toHaveCount(1);
  });

  test('/#pravila shows the rules, and the menu of the phone opens by a tap', async ({ page }) => {
    await page.goto('/#pravila');
    await expect(page.locator('#way-chat')).toBeVisible();
    await expect(page.locator('.way:visible')).toHaveCount(1);
    await page.locator('#way-chat summary').click();
    await expect(page.locator('#chat-rules')).toBeVisible();
    await page.locator('.nav-menu summary').click();
    await expect(page.locator('.nav-menu a', { hasText: 'Правила русского текста' })).toBeVisible();
  });
});

// ---------- What the eye and the reader software get ----------
for (const width of [320, 390, 768, 1440]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`/install/ with each choice: axe, the accent and the width, at ${width}, ${scheme} theme`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await go(page, 'install/');
      for (const way of [...WAYS, 'other']) {
        await page.locator(`[data-way="${way}"]`).click();
        await page.locator('.start summary:visible').evaluateAll((ss) => ss.forEach((s) => { s.parentElement!.setAttribute('open', ''); }));
        if (way !== 'chat') await page.locator(`[data-answer="${scheme === 'light' ? 'yes' : 'no'}"]`).click(); // each answer in one of the themes
        await page.mouse.move(0, 0);
        const bad = (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
        expect(bad, way).toEqual([]);
        expect(strayRed(await accentCensus(page, ACCENT[scheme])), way).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), way).toBe(0);
      }
    });
  }
}

test('a chat that takes no skill has requests of its own; the short rules say on which models they were measured and on which not', async ({ page }) => {
  await go(page, 'install/#way-chat');
  const more = page.locator('.start__more');
  await expect(more.locator('p:visible')).toHaveCount(1);
  await expect(more.locator('p:visible')).toContainText('«Верни как было»');
  await expect(page.locator('.start')).not.toContainText(/ru-check|ru-score/);
  for (const path of ['install/#way-chat', '#way-chat']) { await go(page, path); await expect(page.locator('#way-chat')).toContainText(/Замеры на\s26\sдекабря\s2026\sгода есть для DeepSeek и\sGemini, для «Алисы» и\sГигаЧата пока нет\./); await expect(page.locator('#way-chat')).not.toContainText('ChatGPT'); }
  // The others read what to ask next right here, once the answer has come out right: the three requests of /how/, and no way that takes them off the page.
  const next = page.locator('#next');
  for (const way of ['chatgpt', 'claude', 'agent', 'other']) {
    await go(page, `install/#way-${way}`);
    await expect(more).toBeHidden();
    await expect(next).toBeHidden();
    await page.locator('[data-answer="yes"]').click();
    await expect(next).toBeVisible();
    await expect(next).toHaveText(/^Дальше присылайте свои тексты с\sтакими просьбами: «Вычитай этот текст», «Прогони ru-text по\sэтому письму» \(это полная проверка\) или «Оцени текст от\s0 до\s10»\.$/);
    await expect(next.locator('a')).toHaveCount(0);
  }
});

test('every «Скопировать…» has the picture of copying, and the answer takes the place of the words, not of the picture', async ({ page, browserName }) => {
  // The engine of Safari may refuse a test its clipboard: the button then says so, and the picture has to stay all the same.
  if (browserName === 'chromium') await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  for (const path of ['', 'install/', 'how/']) {
    await go(page, path);
    const buttons = page.locator('.copy');
    expect(await buttons.count()).toBeGreaterThan(0);
    expect(await buttons.evaluateAll((bs) => bs.filter((b) => b.querySelectorAll('.icon--copy').length !== 1).length), path).toBe(0);
  }
  const line = page.locator('.codebox .copy').first();
  await line.click();
  await expect(line).toHaveText(browserName === 'chromium' ? 'Скопировано' : /^(Скопировано|Не скопировалось)$/);
  await expect(line.locator('.icon--copy')).toBeVisible();
  await expect(line).toHaveText('Скопировать строку', { timeout: 4000 });
  await expect(line.locator('.icon--copy')).toBeVisible();
});
