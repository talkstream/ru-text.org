// The attention budget: a page does not ask a reader for more focus than its text needs. Every page in both languages, 1440 × 900 and 390 × 844, screen by screen as a reader scrolls it, without the header and the footer.
// On a screen:
//   lines     links with a line under them, at most 3
//   boxes     frames and grounds, at most 4
//   rules     hairlines outside a table and the graph of /roadmap/, at most 1
//   styles    sizes, weights and colours of text, at most 5
//   decisions things to press, at most 4, on /install/ 6; the places that switch one thing (the round marks, the marked words) are one decision
//   spot      screens whose strongest spot, blurred to about one degree of the eye, lies in the header and not in the content: none. The mark is
//             left out: it is the same on every page and may not be changed, and in bold letters it is stronger than any line of text.
// On a page:  words, 450 on the home page, 1200 on the others. Between pages: sentences that stand word for word on another page, at most 10 %,
// the end of a page and the names of what is pressed (pages, choices, lines that open) apart: one thing has one name everywhere. Chromium alone (playwright.config.ts).
import { test, expect, type Browser, type Page } from '@playwright/test';
import { THOUGHT } from '../src/lib/pages';
import { SITE } from './pages';

const RU = SITE;
/** The English pages keep the same budget. Only the words are counted another way: an article and a pronoun are words there and add no thought, so an
 * English text of the same length to a reader has a third more of them, and a sentence of four Russian words is one of five English ones. */
const BOTH = [...RU, ...RU.map((p) => `en/${p}`)];
const SIZES = [[1440, 900], [390, 844]] as const;
type Kind = 'lines' | 'boxes' | 'rules' | 'styles' | 'decisions' | 'spot' | 'words' | 'repeats';
const LIMITS: Record<Kind, number> = { lines: 3, boxes: 4, rules: 1, styles: 5, decisions: 4, spot: 0, words: 1200, repeats: 10 };
const ENGLISH_WORDS = 1.3;
const russian = (path: string) => path.replace(/^en\//, '');
const limit = (path: string, kind: Kind) => (kind === 'words' ? (russian(path) === '' ? 450 : LIMITS.words) * (path.startsWith('en/') ? ENGLISH_WORDS : 1) : kind === 'decisions' && russian(path) === 'install/' ? 6 : LIMITS[kind]);

/** What a page may exceed for good, each with its reason. An English page has the reasons of its Russian one, and may have some of its own. */
const EXCEPT: Record<string, Partial<Record<Kind, [number, string]>>> = {
  '': {
    decisions: [6, 'the first line of the example ends the first screen, so that the text the title speaks of is seen; and «Перед тем как подключить» has five questions, each with its own way out'],
    styles: [7, 'the same line: the example is set larger than the text, and nowhere else on the site; and the short rules have a button of their own under the red one, so the words of a button come in two colours'],
    repeats: [12, 'the button of ChatGPT stands on two pages and is explained in the same words on both: a visitor who has gone on reads what he knows'],
  },
  'en/install/': { repeats: [14, 'the button of ChatGPT again: one sentence, and the page has seven before an answer to the question of its third step'] },
  'en/ai-text/': { words: [1950, 'seventeen Russian examples, each with its meaning in English under it: whoever reads Russian goes past the one, whoever does not, past the other'] },
  'en/about/': { repeats: [27, 'the author’s line again; in English it falls into one sentence more'] },
  'privacy/': { lines: [7, 'the document of the plugin, shown as its file has it'], decisions: [6, 'the same'] },
  'terms/': { repeats: [19, 'the two papers name one publisher in one form and, when they come out together, one day'] },
  'about/': { repeats: [24, 'the author’s line about himself, in his own words, stands here and on the page for companies'] },
  'install/': {
    decisions: [8, 'two lists under the steps, four programs and four chapters: a reader looks for one name and opens that line alone'],
    repeats: [11, 'the button of ChatGPT is explained in the words of the home page: one sentence, and the page has nine before an answer to the question of its third step'],
  },
  'rules/': {
    decisions: [9, 'the contents of the page, seven themes: a reader goes to his own; and the page of the other numbers, named in the lead'],
    styles: [6, 'the command that counts the rules is set as a code'],
  },
  'check/': { styles: [7, 'a form under the heading: the name of its field, the count of characters two buttons, the red one with white words, and the heading of the next part under them'] },
  'connect/': {
    styles: [7, 'the lead, the address of the server under the red button and the names of the programs meet in one screen'],
    decisions: [7, 'the list of the programs: a reader looks for one name and opens that line alone, as on /install/'],
  },
  'law/': {
    styles: [6, 'the short answer in three columns has names of its own under the lead'],
  },
  'en/law/': { decisions: [5, 'the sources of the fines, whose English names take a line each: a reader opens the one he doubts'] },
  'how/': {
    styles: [7, 'an edit and the whole answer stand right under the requests that bring them, and the line to copy right after: captions, bold words, a code and a button in one screen'],
    decisions: [5, 'the last screen: the end of one part, the two lines that open of the next and the way to the installation'],
  },
  'russia/': { decisions: [12, 'the table of the services: every line names the page it was read on, a reader opens the one he doubts'] },
  'roadmap/': { lines: [4, 'the last lines of the page in their accepted words: the task, the mail, Telegram and GitHub, each inside its sentence'] },
  'support/': {
    decisions: [6, 'the table of the plugin, shown as its file has it: one address for each case, a reader has one case'],
    lines: [7, 'the same table: its links and its addresses of mail stand inside phrases, and there a link is a line'],
  },
};

interface Screen { at: number; lines: string[]; boxes: string[]; rules: number; styles: string[]; decisions: string[] }
/** Everything is collected once in the coordinates of the document and cut by the window under the header. */
const screens = (page: Page): Promise<{ words: number; bar: number; mark: number[]; screens: Screen[] }> => page.evaluate(() => {
  const main = document.querySelector('main')!;
  const bar = document.querySelector<HTMLElement>('.site-header')!.offsetHeight;
  const clear = (c: string) => c === 'transparent' || /,\s*0\)$/.test(c);
  // What waits for approval carries a dashed mark of its own: it is not a thing of the page, and no release has one.
  const shown = (e: Element) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('.vh, .pending') && e.getBoundingClientRect().width > 1;
  const name = (e: Element) => (e.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const y = (r: DOMRect) => r.top + scrollY + r.height / 2;
  const all = [...main.querySelectorAll('*')].filter((e) => !e.closest('svg') && shown(e));
  const at: { kind: 'lines' | 'boxes' | 'rules' | 'styles' | 'decisions'; y: number; end?: number; what: string }[] = [];
  let words = 0;
  for (const e of all) {
    const s = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    if (e.matches('a') && s.textDecorationLine.includes('underline') && s.textDecorationStyle !== 'wavy' && !clear(s.textDecorationColor)) at.push({ kind: 'lines', y: y(e.getClientRects()[0]), what: `${name(e)} [${at.length}]` }); // every line counts, two links of one name too
    if (e.matches('a, button, summary')) {
      const set = e.matches('[aria-pressed]') ? 'the round marks' : e.matches('.spot') ? 'the marked words' : e.matches('a') ? (e as HTMLAnchorElement).href : `press: ${name(e)}`;
      at.push({ kind: 'decisions', y: y(e.getClientRects()[0]), what: set });
    }
    const side = (['Top', 'Right', 'Bottom', 'Left'] as const).map((k) => parseFloat(s[`border${k}Width`]) > 0 && s[`border${k}Style`] !== 'none' && !clear(s[`border${k}Color`]));
    let ground = getComputedStyle(document.documentElement).backgroundColor;
    for (let p = e.parentElement; p; p = p.parentElement) if (!clear(getComputedStyle(p).backgroundColor)) { ground = getComputedStyle(p).backgroundColor; break; }
    const filled = !clear(s.backgroundColor) && s.backgroundColor !== ground;
    if ((side.every(Boolean) || filled) && r.width > 24 && r.height > 14) at.push({ kind: 'boxes', y: r.top + scrollY, end: r.bottom + scrollY, what: `${e.tagName.toLowerCase()}.${e.className}` });
    else if (!e.closest('table, .rm-path') && r.width > 24) {
      if (side[0]) at.push({ kind: 'rules', y: r.top + scrollY, what: String(Math.round((r.top + scrollY) / 2)) });
      if (side[2]) at.push({ kind: 'rules', y: r.bottom + scrollY, what: String(Math.round((r.bottom + scrollY) / 2)) });
      for (const pseudo of ['::before', '::after']) {
        const p = getComputedStyle(e, pseudo);
        const line = parseFloat(p.height) <= 5 && parseFloat(p.width) >= 12 && (!clear(p.backgroundColor) || parseFloat(p.borderTopWidth) > 0);
        if (p.content !== 'none' && p.content !== 'normal' && line) at.push({ kind: 'rules', y: r.top + scrollY, what: `${pseudo} ${Math.round(r.top + scrollY)}` });
      }
    }
  }
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    const e = n.parentElement!;
    if (!n.data.trim() || !shown(e)) continue;
    const s = getComputedStyle(e);
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) if (r.width > 1) at.push({ kind: 'styles', y: y(r), what: `${Math.round(parseFloat(s.fontSize) * 10) / 10}/${s.fontWeight} ${s.color}` });
    words += (n.data.match(/[^\s\u00a0\u202f]+/g) ?? []).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  }
  const step = innerHeight - bar;
  const end = main.getBoundingClientRect().bottom + scrollY;
  const out: Screen[] = [];
  for (let top = bar; top < end - step / 4 || !out.length; top += step) {
    const here = (kind: string) => [...new Set(at.filter((a) => a.kind === kind && (a.end === undefined ? a.y >= top && a.y < top + step : a.y < top + step - 6 && a.end > top + 6)).map((a) => a.what))];
    const boxes = at.filter((a) => a.kind === 'boxes' && a.y < top + step - 6 && a.end! > top + 6).map((a) => a.what);
    out.push({ at: top - bar, lines: here('lines'), boxes, rules: here('rules').length, styles: here('styles'), decisions: here('decisions') });
  }
  const m = document.querySelector('.site-header .lockup')!.getBoundingClientRect();
  return { words, bar, mark: [m.left, m.top, m.right, m.bottom], screens: out };
});

/** The squint: the difference from the ground of the page in Lab, blurred to about a degree of the eye; true when its peak is under the header. */
async function strongest(helper: Page, shot: Buffer, bar: number, mark: number[], sigma: number): Promise<{ inContent: boolean; x: number; y: number }> {
  return helper.evaluate(async ([png, bar, mark, sigma]) => {
    const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const canvas = new OffscreenCanvas(image.width, image.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(0, 0, image.width, image.height);
    const linear = Float32Array.from({ length: 256 }, (_, v) => (v / 255 > 0.04045 ? ((v / 255 + 0.055) / 1.055) ** 2.4 : v / 255 / 12.92));
    const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const lab = (i: number) => {
      const [r, g, b] = [linear[data[i]], linear[data[i + 1]], linear[data[i + 2]]];
      const [x, y, z] = [f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), f(0.2126 * r + 0.7152 * g + 0.0722 * b), f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089)];
      return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
    };
    const CELL = 8;
    const [w, h] = [Math.floor(image.width / CELL), Math.floor(image.height / CELL)];
    const paper = lab(4 * (image.width * (Number(bar) + 2) + 2));
    const seen = new Float32Array(w * h);
    const cache = new Map<number, number>();
    for (let y = 0; y < h * CELL; y++) for (let x = 0; x < w * CELL; x++) {
      if (x >= mark[0] && x < mark[2] && y >= mark[1] && y < mark[3]) continue;
      const i = 4 * (y * image.width + x);
      const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
      let d = cache.get(key);
      if (d === undefined) { const c = lab(i); d = Math.min(255, 2.5 * Math.hypot(c[0] - paper[0], c[1] - paper[1], c[2] - paper[2])); cache.set(key, d); }
      seen[Math.floor(y / CELL) * w + Math.floor(x / CELL)] += d / (CELL * CELL);
    }
    const s = Number(sigma) / CELL;
    const reach = Math.ceil(3 * s);
    const weight = Array.from({ length: 2 * reach + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * s * s)));
    const blur = (from: Float32Array, dx: number, dy: number) => from.map((_, i) => {
      const [x, y] = [i % w, Math.floor(i / w)];
      let sum = 0;
      for (let k = -reach; k <= reach; k++) { const [a, b] = [x + k * dx, y + k * dy]; if (a >= 0 && b >= 0 && a < w && b < h) sum += from[b * w + a] * weight[k + reach]; }
      return sum;
    });
    const soft = blur(blur(seen, 1, 0), 0, 1);
    let peak = 0;
    soft.forEach((v, i) => { if (v > soft[peak]) peak = i; });
    const y = (Math.floor(peak / w) + 0.5) * CELL;
    return { inContent: y > Number(bar), x: Math.round((peak % w) * CELL), y: Math.round(y) };
  }, [shot.toString('base64'), bar, mark, sigma] as const);
}

test.describe('the attention budget', () => {
  const measure = async (browser: Browser, path: string) => {
    const most: Partial<Record<Kind, number>> = {};
    const where: string[] = [];
    for (const [width, height] of SIZES) {
      const context = await browser.newContext({ viewport: { width, height }, colorScheme: 'light', reducedMotion: 'reduce' });
      const page = await context.newPage();
      const helper = await context.newPage();
      await page.goto(`/${path}`);
      await page.evaluate(() => document.fonts.ready);
      const got = await screens(page);
      const count = (kind: Kind, n: number, at: string, what: readonly string[] = []) => {
        most[kind] = Math.max(most[kind] ?? 0, n);
        if (n > limit(path, kind)) where.push(`${kind} ${n} at ${width}, ${at}${what.length ? `: ${what.join(' · ')}` : ''}`);
      };
      count('words', got.words, 'the page');
      let above = 0;
      for (const [i, s] of got.screens.entries()) {
        for (const kind of ['lines', 'boxes', 'styles', 'decisions'] as const) count(kind, s[kind].length, `screen ${i + 1}`, s[kind]);
        count('rules', s.rules, `screen ${i + 1}`);
        await page.evaluate((to) => scrollTo(0, to), s.at);
        const spot = await strongest(helper, await page.screenshot(), got.bar, got.mark, width > 600 ? 24 : 16);
        if (!spot.inContent) { above++; where.push(`spot in the header at ${width}, screen ${i + 1} (${spot.x}, ${spot.y})`); }
      }
      most.spot = (most.spot ?? 0) + above;
      await context.close();
    }
    return { most, where };
  };

  for (const path of BOTH) {
    test(`/${path} asks no more of a reader than the budget`, async ({ browser }) => {
      test.setTimeout(120_000);
      const { most, where } = await measure(browser, path);
      const over: string[] = [];
      for (const kind of Object.keys(most) as Kind[]) {
        const n = most[kind]!;
        const excepted = EXCEPT[path]?.[kind]?.[0];
        const allowed = Math.max(limit(path, kind), excepted ?? EXCEPT[russian(path)]?.[kind]?.[0] ?? 0);
        if (n > allowed) over.push(`${kind}: ${n}, allowed ${allowed}`);
        // An exception is as wide as its reason: a page that has come under its number gives the rest back. One is the play of the cut between
        // two screens, which a line more or less of text moves; a count of words has a twentieth, the play of an ordinary edit.
        if (excepted !== undefined && n < excepted - (kind === 'words' ? excepted / 20 : 1)) over.push(`${kind}: ${n}, the exception says ${excepted}: narrow it or take it out`);
      }
      if (process.env.ATTENTION) console.log(`/${path} ${JSON.stringify(most)}`);
      expect(over, where.join('\n')).toEqual([]);
    });
  }

  test('no page tells what another page has told: sentences of four words and more that stand word for word on two pages', async ({ page }) => {
    const plain = (s: string) => s.replace(/[\s\u00a0\u202f]+/g, ' ').toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, '').trim();
    const said = new Map<string, Set<string>>();
    for (const path of BOTH) {
      await page.goto(`/${path}`);
      const text = await page.evaluate(() => { document.querySelectorAll('.vh, main > .sec:has(.end), .go, .choice, .btn, summary').forEach((e) => e.remove()); return document.querySelector('main')!.innerText; });
      said.set(path, new Set(text.split(/(?<=[.!?:])\s+|\n+/).filter((s) => s.split(/\s+/).length >= (path.startsWith('en/') ? 5 : 4)).map(plain).filter((s) => s && ![THOUGHT.ru, THOUGHT.en].map(plain).includes(s))));
    }
    const over: string[] = [];
    const english = (p: string) => p.startsWith('en/');
    for (const [path, mine] of said) {
      // The other language is no other page: a Russian example stands in both.
      const twice = [...mine].filter((s) => [...said].some(([other, theirs]) => other !== path && english(other) === english(path) && theirs.has(s)));
      const share = Math.round((100 * twice.length) / Math.max(1, mine.size));
      const allowed = Math.max(LIMITS.repeats, (EXCEPT[path]?.repeats ?? EXCEPT[russian(path)]?.repeats)?.[0] ?? 0);
      if (process.env.ATTENTION) console.log(`/${path} repeats ${share} % (${twice.length} of ${mine.size})`);
      if (share > allowed) over.push(`/${path}: ${share} %, allowed ${allowed}: ${twice.slice(0, 5).join(' | ')}`);
      if (EXCEPT[path]?.repeats && share < EXCEPT[path].repeats[0] - 1) over.push(`/${path}: repeats ${share} %, the exception says ${EXCEPT[path].repeats[0]}: narrow it or take it out`);
    }
    expect(over).toEqual([]);
  });
});
