// The law of motion (DESIGN.md, «Motion»): it helps to keep the place and is not there to be looked at. Five lines:
//   1. One curve and three times: 120 ms answers and takes away, 180 ms opens, 900 ms is the trace of a jump.
//   2. What moves answers a press, and is only what the press has changed: the pressed thing, the buttons, the grounds and the headings stand.
//   3. A line opens as a curtain: its text stands, the lines under it go down; pressed again halfway it turns back from where it is.
//   4. Nothing moves by itself: not at the load, not at a scroll (the line under the header aside), not when a word comes back.
//   5. Whoever asked for less motion has the end at once.
// Every other suite runs with the motion off (playwright.config.ts); this one alone switches it on. A curtain is measured by its height: no engine
// lists it in document.getAnimations(). The clock of the page is slowed where frames are counted, so that a busy machine reads them too.
import { test, expect, type Page } from '@playwright/test';
import { colour } from './colours';

test.use({ reducedMotion: 'no-preference', colorScheme: 'light', viewport: { width: 1440, height: 900 } });

const RU = ['', 'install/', 'how/', 'rules/', 'ai-text/', 'russia/', 'about/', 'roadmap/', 'new/', 'changelog/', 'privacy/', 'terms/', 'security/', 'support/', 'b2b/', 'dashboard/', '404.html'];
const CURVE = 'cubic-bezier(0.2, 0, 0, 1)';
const WAYS = ['chatgpt', 'claude', 'chat', 'agent', 'other'];
const go = async (page: Page, path: string) => { await page.goto(`/${path}`); await page.evaluate(() => document.fonts.ready); };
/** The clock of the page, ten times slower: the durations are tokens, and a token is one property of the root. */
const slow = (page: Page) => page.evaluate(() => { for (const [k, v] of [['1', '1200ms'], ['2', '1800ms'], ['3', '9000ms']]) document.documentElement.style.setProperty(`--motion-dur-${k}`, v); });
/** What runs now: the property or the name of the animation, its time, its curve and the thing that moves. */
const running = (page: Page) => page.evaluate(() => document.getAnimations().map((a) => {
  const t = a.effect!.getComputedTiming();
  const e = (a.effect as KeyframeEffect).target!;
  return { what: (a as CSSTransition).transitionProperty ?? (a as CSSAnimation).animationName, ms: Number(t.duration), of: `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${[...e.classList].map((c) => `.${c}`).join('')}` };
}));

interface Seen { said: string[] }
/** Everything that starts to move is written down from the first byte of the page, and so is the height of the lines in every frame. */
const watch = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as Seen;
  w.said = [];
  for (const type of ['transitionrun', 'animationstart']) {
    addEventListener(type, (e) => {
      const t = e.target as Element;
      w.said.push(`${(e as TransitionEvent).propertyName ?? (e as AnimationEvent).animationName} of ${t.tagName.toLowerCase()}${t.classList.length ? `.${t.classList[0]}` : ''}`);
    }, true);
  }
});
const heard = (page: Page) => page.evaluate(() => [...new Set((window as unknown as Seen).said.splice(0))]);
const frames = (page: Page, n = 6) => page.evaluate(async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r)); }, n);

test('1. three times and one curve, on every thing of every page and its pseudo-elements, shut and open', async ({ page }) => {
  for (const path of RU) {
    await go(page, path);
    for (const open of [false, true]) {
      const odd = await page.evaluate(([CURVE, open]) => {
        if (open) document.querySelectorAll('details').forEach((d) => { d.open = true; });
        return [...document.querySelectorAll('*')].flatMap((e) => [null, '::before', '::after', ...(e.matches('details') ? ['::details-content'] : [])].flatMap((p) => {
          const s = getComputedStyle(e, p);
          const parts = (v: string) => v.split(/, (?=[a-z0-9])(?![^(]*\))/).filter(Boolean);
          const wrong = ([[s.transitionDuration, s.transitionTimingFunction, ['0.12s', '0.18s']], [s.animationDuration, s.animationTimingFunction, ['0.12s', '0.9s']]] as const).flatMap(([time, curve, known]) => {
            const times = parts(time).filter((t) => t !== '0s');
            return times.length ? [...times.filter((t) => !known.some((k) => k === t)), ...parts(curve).filter((c) => c !== CURVE)] : [];
          });
          wrong.push(...[s.transitionDelay, s.animationDelay].flatMap(parts).filter((d) => d !== '0s'), ...parts(s.animationIterationCount).filter((c) => c !== '1'));
          return wrong.length ? [`${e.tagName}.${e.classList[0] ?? ''}${p ?? ''}: ${wrong.join(' ')}`] : [];
        }));
      }, [CURVE, open] as const);
      expect(odd, `/${path}, ${open ? 'open' : 'shut'}`).toEqual([]);
    }
  }
});

test('4. nothing moves at the load or at a scroll but the line under the header; an address with a place in it leaves its trace there', async ({ page }) => {
  test.setTimeout(90_000);
  await watch(page);
  const line = /^border-(top|right|bottom|left)-color of header\.site-header$/;
  for (const path of [...RU, 'install/#way-claude', 'install/#way-other']) {
    await page.goto('about:blank');
    await go(page, path);
    await frames(page);
    expect(await heard(page), `/${path} at the load`).toEqual([]);
    await page.evaluate(() => scrollBy(0, 400));
    await frames(page);
    expect((await heard(page)).filter((s) => !line.test(s)), `/${path} at a scroll`).toEqual([]);
  }
  for (const [path, place] of [['rules/#r21', 'trace of span.tbl__rule'], ['rules/#punctuation', 'trace of h2.headline'], ['ai-text/#ad-9', 'trace of h3.title'], ['how/#limits', 'trace of dt.title'], ['install/#cursor', 'trace of summary'], ['install/#not-loaded', 'trace of span']]) {
    await page.goto('about:blank');
    await go(page, path);
    await frames(page);
    expect((await heard(page)).filter((s) => !line.test(s)), path).toEqual([place]);
  }
});

test('4. a style sheet that comes late finds nothing to move: no button fades out of the look of the browser', async ({ page }) => {
  await watch(page);
  let late = 0;
  await page.route('**/*.css', async (route) => { await new Promise((r) => setTimeout(r, late)); await route.continue(); });
  for (late of [0, 120, 400]) {
    for (const path of ['', 'install/', 'install/#cursor', 'install/#not-loaded']) {
      await page.goto('about:blank');
      await go(page, path);
      await frames(page);
      expect((await heard(page)).filter((s) => !/^border-(top|right|bottom|left)-color of header/.test(s)), `/${path}, ${late} ms late`).toEqual(path.includes('#') ? [`trace of ${path.endsWith('not-loaded') ? 'span' : 'summary'}`] : []);
    }
  }
});

test('3. a line opens as a curtain: the pressed name and the text stand, the lines under it go down; it leaves the same way, and faster', async ({ page }) => {
  test.setTimeout(90_000);
  for (const [path, q] of [['b2b/', '.fold'], ['install/', '#way-chatgpt .fold'], ['install/#way-chat', '#way-chat .fold'], ['install/#way-other', '#way-other .fold'], ['roadmap/', '.fold']]) {
    await page.goto('about:blank');
    await go(page, path);
    await page.evaluate((q) => scrollBy(0, document.querySelector(q)!.getBoundingClientRect().top - 220), q);
    await slow(page);
    const way = await page.evaluate(async (q) => {
      const d = document.querySelector<HTMLDetailsElement>(q)!;
      const s = d.querySelector('summary')!;
      const body = d.querySelector('.fold__body')!;
      const shot = () => ({ h: d.getBoundingClientRect().height, top: s.getBoundingClientRect().top, text: body.getBoundingClientRect().top - s.getBoundingClientRect().bottom });
      const run = async (until: (h: number) => boolean) => {
        const out = [shot()];
        const t0 = performance.now();
        s.click();
        // The time is the one the curtain is given, not the one the clock on the wall shows: a busy machine once made 1.2 s of three (26.12.2026).
        const given = parseFloat(getComputedStyle(d, '::details-content').transitionDuration);
        do { await new Promise((r) => requestAnimationFrame(r)); out.push(shot()); } while (!until(out.at(-1)!.h) && performance.now() - t0 < 15_000);
        return { out, given };
      };
      const shut = shot().h;
      d.open = true;
      const full = shut + body.getBoundingClientRect().height;
      d.open = false;
      while (shot().h > shut + 0.5) await new Promise((r) => requestAnimationFrame(r));
      const come = await run((h) => h >= full - 0.5);
      const go = await run((h) => h <= shut + 0.5);
      return { shut, full, come, go };
    }, q);
    const [up, down] = [way.come.out.map((f) => f.h), way.go.out.map((f) => f.h)];
    const between = (hs: number[]) => hs.filter((h) => h > way.shut + 1 && h < way.full - 1).length;
    expect(between(up), `${path} ${q} opens through its middle`).toBeGreaterThan(5);
    expect(between(down), `${path} ${q} shuts through its middle`).toBeGreaterThan(5);
    for (const [i, h] of up.entries()) if (i) expect(h, `${path} ${q} only grows`).toBeGreaterThanOrEqual(up[i - 1] - 0.1);
    for (const [i, h] of down.entries()) if (i) expect(h, `${path} ${q} only shrinks`).toBeLessThanOrEqual(down[i - 1] + 0.1);
    expect(Math.abs(up.at(-1)! - way.full)).toBeLessThanOrEqual(1);
    for (const f of [...way.come.out, ...way.go.out.slice(0, -1)]) {
      expect(Math.abs(f.top - way.come.out[0].top), `${path} ${q}: the pressed line stands`).toBeLessThanOrEqual(1);
      expect(Math.abs(f.text), `${path} ${q}: the text stands under it`).toBeLessThanOrEqual(1);
    }
    expect([way.come.given, way.go.given], `${path} ${q} leaves faster than it came`).toEqual([1.8, 1.2]);
  }
});

test('3. a second press halfway turns the curtain back from where it is, and a third one forward again', async ({ page }) => {
  await go(page, 'install/#way-chat');
  await slow(page);
  const hs = await page.evaluate(async () => {
    const d = document.querySelector<HTMLDetailsElement>('#way-chat .fold')!;
    const h = () => d.getBoundingClientRect().height;
    const next = () => new Promise((r) => requestAnimationFrame(r));
    const press = async (go: (v: number) => boolean) => { const from = h(); d.querySelector('summary')!.click(); await next(); const first = h(); while (go(h())) await next(); return { from, first, to: h() }; };
    const shut = h();
    const full = shut + d.querySelector('.fold__body')!.scrollHeight;
    const a = await press((v) => v < (shut + full) / 2);
    const b = await press((v) => v > shut + (full - shut) / 4);
    const c = await press((v) => v < full - 1);
    return { full, a, b, c };
  });
  const step = hs.full / 8; // a leap would be the whole way or none of it
  expect(Math.abs(hs.b.first - hs.b.from)).toBeLessThan(step);
  expect(hs.b.first).toBeLessThanOrEqual(hs.b.from + 0.5);
  expect(Math.abs(hs.c.first - hs.c.from)).toBeLessThan(step);
  expect(hs.c.first).toBeGreaterThanOrEqual(hs.c.from - 0.5);
  expect(hs.c.to).toBeGreaterThan(hs.full - 2);
});

test('3. an address finds its line open at once, so the jump has the page at its full height', async ({ page }) => {
  await go(page, 'install/');
  await slow(page);
  for (const id of ['not-loaded', 'copilot', 'cursor', 'update']) {
    const at = await page.evaluate(async (id) => {
      location.hash = id;
      await new Promise((r) => addEventListener('hashchange', r, { once: true }));
      const at = document.getElementById(id)!;
      const d = at.closest('details') ?? at.querySelector('details')!;
      const one = [d.getBoundingClientRect().height, d.getBoundingClientRect().top];
      await new Promise((r) => setTimeout(r, 300));
      return { one, two: [d.getBoundingClientRect().height, d.getBoundingClientRect().top], open: d.open };
    }, id);
    expect(at.open, id).toBe(true);
    expect(at.two, id).toEqual(at.one);
  }
});

/** A press on a ring: what is wrong with what moves, and how much moves. */
const choose = (page: Page, to: string) => page.evaluate((to) => {
  document.getAnimations().forEach((a) => a.finish());
  const shown = () => { const out = new Set<Text>(); const w = document.createTreeWalker(document.querySelector('.start')!, NodeFilter.SHOW_TEXT); while (w.nextNode()) { if (w.currentNode.textContent!.trim() && w.currentNode.parentElement!.checkVisibility()) out.add(w.currentNode as Text); } return out; };
  const was = shown();
  document.querySelector<HTMLElement>(`button[data-way="${to}"]`)!.click();
  const moving = document.getAnimations().map((a) => [(a as CSSAnimation).animationName, (a.effect as KeyframeEffect).target!] as const).filter(([name]) => name);
  const wrong = moving.filter(([name]) => name !== 'come').map(([name]) => name);
  for (const [, e] of moving) if (e.closest('.btn, h2, .choices') || e.querySelector(':scope > .btn--primary, :scope > .way__row > .btn, h2')) wrong.push(`${e.tagName}.${e.className}`);
  const under = (t: Text) => moving.some(([, e]) => e.contains(t));
  for (const t of shown()) if (under(t) === was.has(t) && !t.parentElement!.closest('.btn, h2, .choices, .vh')) wrong.push(`${was.has(t) ? 'stood and moves' : 'new and stands'}: ${t.textContent!.trim().slice(0, 30)}`);
  return { wrong, moving: moving.length };
}, to);
/** Laid open: the help inside a way comes with it. The help of the third step shuts with a choice: another program is asked about anew. */
const helpOpen = (page: Page) => page.evaluate(() => document.querySelectorAll<HTMLDetailsElement>('.start .way .fold').forEach((d) => { d.open = true; }));

for (const [path, ways] of [['', WAYS.slice(0, 4)], ['install/', WAYS]] as const) {
  test(`2. /${path}: a choice brings in the new words, all of them and nothing else; the buttons and the headings stand`, async ({ page }) => {
    test.setTimeout(60_000);
    for (const from of ways) {
      for (const to of ways.filter((w) => w !== from)) {
        // The first press after a load, then the way back, then the same ring again.
        await page.goto('about:blank');
        await go(page, `${path}#way-${from}`);
        await slow(page);
        await helpOpen(page);
        for (const [a, b] of [[from, to], [to, from]]) {
          const there = await choose(page, b);
          expect(there.wrong, `${a} → ${b}`).toEqual([]);
          expect(there.moving, `${a} → ${b}`).toBeGreaterThan(0);
        }
        expect((await choose(page, from)).moving, `${from} pressed again`).toBe(0);
      }
    }
  });
}

test('2. a line that was jumped to and is shown again by a choice leaves no second trace, and a help opened later brings no second coming', async ({ page }) => {
  await go(page, 'install/#copilot');
  await page.locator('[data-way="chatgpt"]').click();
  await watchNow(page);
  await page.locator('[data-way="other"]').click();
  await page.locator('[data-way="other"]').click();
  await frames(page);
  expect((await heard(page)).filter((s) => s.startsWith('trace'))).toEqual([]);
  await page.locator('[data-way="agent"]').click();
  await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
  await frames(page);
  await heard(page);
  // The answer brings its help in, as a whole and once.
  await page.locator('[data-answer="no"]').click();
  await frames(page);
  expect((await heard(page)).filter((s) => s.startsWith('come'))).toEqual(['come of div']);
});
async function watchNow(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as Seen;
    w.said = [];
    for (const type of ['transitionrun', 'animationstart']) addEventListener(type, (e) => { const t = e.target as Element; w.said.push(`${(e as TransitionEvent).propertyName ?? (e as AnimationEvent).animationName} of ${t.tagName.toLowerCase()}`); }, true);
  });
}

test('2. the note of the example: its ground stands, its words come in; the pressed wave is dark at once, the one before it fades', async ({ page }) => {
  await go(page, '');
  await slow(page);
  const r = await page.evaluate(() => {
    const spots = [...document.querySelectorAll<HTMLElement>('.spot')];
    const dark = getComputedStyle(spots[0]).backgroundColor;
    spots[3].click();
    const li = document.querySelector('.ex__notes li.is-on')!;
    return {
      moving: document.getAnimations().map((a) => `${(a as CSSTransition).transitionProperty} ${(a.effect as KeyframeEffect).target!.closest('.spot') ? 'wave' : (a.effect as KeyframeEffect).target!.parentElement === li ? 'words' : 'other'}`),
      children: li.children.length,
      now: getComputedStyle(spots[3]).backgroundColor === dark,
      before: getComputedStyle(spots[0]).backgroundColor === dark,
    };
  });
  expect([...new Set(r.moving)].sort()).toEqual(['background-color wave', 'opacity words']);
  expect(r.moving.filter((m) => m === 'opacity words')).toHaveLength(r.children);
  expect(r.moving.filter((m) => m === 'background-color wave')).toHaveLength(1);
  expect(r.now).toBe(true);
});

// At 320 and at 601 the label stands in two lines.
for (const width of [1440, 601, 390, 320]) {
  test(`2. «Скопировано» at ${width}: the words come in, the picture and the button stand; the label comes back without a motion`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.resolve() }, configurable: true }); });
    await go(page, 'install/#way-chat');
    const button = page.locator('#way-chat .copy');
    const place = () => button.evaluate((b) => { const [a, i] = [b.getBoundingClientRect(), b.querySelector('.icon')!.getBoundingClientRect()]; return [a.x, a.y, a.width, a.height, i.x, i.y].map((v) => Math.round(v * 10) / 10); });
    const rest = await place();
    for (const again of [1, 2]) {
      const moving = await button.evaluate(async (b) => { document.getAnimations().forEach((a) => a.finish()); (b as HTMLElement).click(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); return document.getAnimations().filter((a) => (a as CSSAnimation).animationName).map((a) => `${(a as CSSAnimation).animationName} ${((a.effect as KeyframeEffect).target as Element).textContent}`); });
      expect(moving, `press ${again}`).toEqual(['come Скопировано']);
      expect(await place(), `press ${again}`).toEqual(rest);
    }
    await frames(page); // the last coming has been said by now
    await watchNow(page);
    await expect(button).toHaveText('Скопировать правила', { timeout: 4000 });
    await frames(page);
    expect(await heard(page)).toEqual([]);
    expect(await place()).toEqual(rest);
    expect(await button.evaluate((b) => [b.getAttribute('style'), b.querySelector('.copy__words')!.getAttribute('style'), b.querySelector('.copy__words')!.className].map((s) => s || ''))).toEqual(['', '', 'copy__words']);
  });
}

test('2. on a phone the menu comes from under the header by 8 px and leaves at once; the framed menu of a wide window stands at once', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await go(page, '');
  await slow(page);
  const list = page.locator('.nav-menu__list');
  const y = await page.evaluate(() => { document.querySelector<HTMLElement>('.nav-menu > summary')!.click(); return [document.querySelector('.nav-menu__list')!.getBoundingClientRect().top, document.querySelector('.site-header')!.getBoundingClientRect().bottom]; });
  expect(Math.round(y[1] - y[0])).toBeGreaterThanOrEqual(7);
  expect(Math.round(y[1] - y[0])).toBeLessThanOrEqual(9);
  expect((await running(page)).map((a) => `${a.what} ${a.of}`).sort()).toEqual(['clip-path div.nav-menu__list', 'translate div.nav-menu__list']);
  await page.locator('.nav-menu > summary').click();
  await expect(list).toBeHidden();
  expect((await running(page)).filter((a) => a.of.includes('nav-menu__list'))).toEqual([]);
  await page.setViewportSize({ width: 768, height: 844 });
  await page.evaluate(() => document.querySelector<HTMLElement>('.nav-menu > summary')!.click());
  await expect(list).toBeVisible();
  expect((await running(page)).filter((a) => a.of.includes('nav-menu__list'))).toEqual([]);
});

test('2. a press is answered in the same frame, the red button too: its ground changes at once and goes in 120 ms', async ({ page }) => {
  await go(page, 'install/#way-chat');
  for (const q of ['#way-chat .btn--primary', 'button[data-way="claude"]', '#way-chat .fold > summary', '.site-header .connect']) {
    const thing = page.locator(q);
    await page.mouse.move(2, 500);
    await frames(page, 12);
    const ground = () => thing.evaluate((e) => getComputedStyle(e).backgroundColor);
    const rest = await ground();
    await thing.hover();
    await page.mouse.down();
    const pressed = await ground();
    expect(pressed, q).not.toBe(rest);
    expect((await running(page)).filter((a) => a.what === 'background-color'), q).toEqual([]);
    await page.mouse.move(2, 500);
    await page.mouse.up();
  }
});

test('2. the theme turns in one frame: the red button does not come after the page', async ({ page }) => {
  await go(page, '');
  await slow(page);
  await page.locator('.nav-menu > summary').click();
  await page.evaluate(() => {
    const w = window as unknown as Seen;
    w.said = [];
    const look = () => { w.said.push(['.btn--primary', '.nav-menu__list', 'html'].map((q) => getComputedStyle(document.querySelector(q)!).backgroundColor).join(' ')); if (w.said.length < 5) requestAnimationFrame(look); };
    document.querySelector('.nav-menu [data-theme-button]')!.addEventListener('click', () => requestAnimationFrame(look));
  });
  await page.locator('.nav-menu [data-theme-button]').click();
  await expect.poll(() => page.evaluate(() => (window as unknown as Seen).said.length)).toBe(5);
  expect(await heard(page)).toEqual([['action', 'over', 'bg'].map((role) => colour('dark', role)).join(' ')]);
});

test('4. a jump leaves one trace, under the name it was made for, and a second jump another one', async ({ page }) => {
  await watch(page);
  await go(page, 'rules/');
  for (const [hash, text] of [['punctuation', 'Пунктуация'], ['ux', 'UX-тексты']]) {
    await page.locator(`main .contents a[href="#${hash}"], main a[href="#${hash}"]`).first().click();
    const now = await page.evaluate(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName).map((a) => [(a as CSSAnimation).animationName, Number(a.effect!.getComputedTiming().duration), ((a.effect as KeyframeEffect).target as Element).textContent]));
    expect(now).toEqual([['trace', 900, text]]);
    // The ground lies under the words, not across the column.
    expect(await page.locator(`#${hash}`).evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return e.getBoundingClientRect().width - r.getBoundingClientRect().width; })).toBeLessThanOrEqual(1);
  }
});

test.describe('5. whoever asked for less motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('has the end of everything in the very first frame', async ({ page }) => {
    await watch(page);
    for (const path of ['install/#cursor', 'rules/#r21', 'b2b/', '']) {
      await page.goto('about:blank');
      await go(page, path);
      await page.evaluate(() => scrollBy(0, 300));
      const jumps = await page.evaluate(async () => {
        const out: string[] = [];
        for (const d of document.querySelectorAll<HTMLDetailsElement>('main .fold')) {
          if (!d.checkVisibility()) continue;
          for (let i = 0; i < 2; i++) {
            d.querySelector('summary')!.click();
            await new Promise((r) => requestAnimationFrame(r));
            const h = d.getBoundingClientRect().height;
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            if (Math.abs(d.getBoundingClientRect().height - h) > 0.5) out.push(`${d.textContent!.trim().slice(0, 30)}: ${h}`);
          }
        }
        for (const q of ['[data-way="claude"]', '[data-way="other"]', '.spot:last-of-type', '.copy', '.nav-menu > summary', '[data-theme-button]']) document.querySelector<HTMLElement>(q)?.click();
        await new Promise((r) => requestAnimationFrame(r));
        return [...out, ...document.getAnimations().map(() => 'an animation runs')];
      });
      expect(jumps, path).toEqual([]);
      expect(await heard(page), path).toEqual([]);
    }
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('3. a line opens and shuts by a press, and shows its text whole', async ({ page }) => {
    for (const [path, q] of [['b2b/', '.fold'], ['install/', '#way-chatgpt .fold']]) {
      await page.goto(`/${path}`);
      const line = page.locator(q).first();
      const text = line.locator('.fold__body > :last-child');
      const height = async () => (await line.boundingBox())!.height;
      const shut = await height();
      await line.locator('summary').click();
      await expect.poll(async () => { const [a, b] = [(await line.boundingBox())!, (await text.boundingBox())!]; return a.y + a.height >= b.y + b.height; }).toBe(true);
      await expect.poll(height).toBeGreaterThan(shut + 60);
      await line.locator('summary').click();
      await expect.poll(height).toBe(shut);
    }
  });
});

test('a touch is answered in the ink of the page, not in the blue of the browser; the ground of a line keeps off the ground of the command', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    const [tap, r, g, b] = await page.evaluate(() => {
      const c = document.createElement('canvas').getContext('2d')!;
      const tap = getComputedStyle(document.documentElement).getPropertyValue('-webkit-tap-highlight-color');
      c.fillStyle = tap;
      c.fillRect(0, 0, 1, 1);
      return [tap, ...c.getImageData(0, 0, 1, 1).data];
    });
    expect(Math.max(+r, +g, +b) - Math.min(+r, +g, +b), `${scheme}: ${tap}`).toBeLessThanOrEqual(16);
    expect(String(tap), scheme).not.toMatch(/transparent|, 0\)$|\/ 0\)$/);
  }
  await page.locator('[data-way="agent"]').click();
  const gap = await page.locator('#way-agent .way__text > pre + .fold').evaluate((e) => e.getBoundingClientRect().top - e.previousElementSibling!.getBoundingClientRect().bottom);
  expect(gap).toBeGreaterThanOrEqual(8);
});
