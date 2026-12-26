// Gate: the English half of the site stands beside the Russian one and does not fall behind it.
//   1. every Russian page has its English page, with the same sections in the same order (an English page may have more of them);
//   2. on an English page Russian words stand only inside an element with lang="ru": a screen reader changes its voice there, and a sentence left
//      in Russian by mistake is seen here;
//   3. every number of the Russian page stands on the English one: a price, a term or a count changed in one language is seen at once;
//   4. the English page has been read against the Russian one as it is now. src/data/en/read.json keeps a print of every block of the Russian page,
//      taken when the two were last brought in line; a block that has changed since then turns the gate red, and the page and the block are named.
// When the English text is in line again: node scripts/check-en.mjs --read how rules (after a build). It takes a page only if its English text has
// changed too; when nothing had to change there (a comma, a no-break space), say so with --same.
// Usage: node scripts/check-en.mjs [--root DIR] [--read page… [--same]]   (the home page is called «home»)
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { rootOf } from './lib-safe.mjs';
import { PAGES } from '../src/lib/pages.ts';

export const SLUGS = ['home', ...PAGES.map((p) => p.slug)];
const RECORD = 'src/data/en/read.json';
const print = (s) => createHash('sha256').update(s).digest('hex').slice(0, 8);

const ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"' };
const plain = (s) => s.replace(/&(?:(nbsp|amp|lt|gt|quot)|#(\d+)|#x([\da-f]+));/gi, (_, name, dec, hex) => (name ? ENTITIES[name.toLowerCase()] : String.fromCodePoint(dec ? Number(dec) : parseInt(hex, 16)))).replace(/[\u00A0\u202F\s]+/g, ' ').replace(/\u00AD/g, '').trim();
/** Without what no reader sees and without the marks of what waits for a release. */
const cleaned = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, '').replace(/<span class="pending"[^>]*>[\s\S]*?<\/span>/g, '');
const head = (html) => [/<title>([^<]*)/.exec(html)?.[1], /<meta name="description" content="([^"]*)/.exec(html)?.[1]].filter(Boolean).map(plain);
const main = (html) => /<main\b[\s\S]*<\/main>/.exec(html)?.[0] ?? '';

/** The text of a page block by block: its title and description, then every paragraph, name, cell and button of <main>, and the labels said aloud. */
export const blocks = (html) => [...head(html), ...inside(html)];
function inside(html) {
  const body = main(cleaned(html));
  const labels = [...body.matchAll(/\saria-label="([^"]*)"/g)].map((m) => plain(m[1]));
  const text = body.replace(/<\/?(span|b|i|em|strong|a|code|mark|ins|wbr|time|br)\b[^>]*>/g, (_, t) => (t === 'br' ? '\n' : '')).replace(/<[^>]+>/g, '\n').split('\n').map(plain).filter(Boolean);
  return [...labels, ...text];
}
export const sections = (html) => [...main(html).matchAll(/<section\b[^>]*\saria-labelledby="([^"]*)"/g)].map((m) => m[1]);

/** The numbers of <main>, each as often as it stands there: «1 200», «1,200» and «1200» are one number, «7,5» and “7.5” too. */
export function numbers(html) {
  const text = inside(html).join('\n').replace(/(?<=\d)[ ,](?=\d{3}(?!\d))/g, '');
  const out = new Map();
  for (const [n] of text.matchAll(/\d+(?:[.,]\d+)*/g)) out.set(n.replace(/,/g, '.'), (out.get(n.replace(/,/g, '.')) ?? 0) + 1);
  return out;
}

const CYRILLIC = /[А-Яа-яЁё]/;
/** Russian that is not said to be Russian: the words of a page outside lang="ru", its title, description and labels. */
export function unmarked(html) {
  const out = head(html).filter((s) => CYRILLIC.test(s));
  const stack = [];
  const src = cleaned(html).replace(/^[\s\S]*?<body\b/, '<body');
  const russian = () => stack.some((e) => e.ru);
  let last = 0;
  for (const m of src.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g)) {
    const text = src.slice(last, m.index);
    if (CYRILLIC.test(text) && !russian()) out.push(plain(text));
    last = m.index + m[0].length;
    const [, shut, name, attrs] = m;
    if (shut) { const at = stack.findLastIndex((e) => e.name === name); if (at >= 0) stack.length = at; continue; }
    const ru = /\slang="ru"/.test(attrs);
    for (const a of attrs.matchAll(/\s(?:aria-label|alt|title|data-label)="([^"]*)"/g)) if (CYRILLIC.test(a[1]) && !ru && !russian()) out.push(plain(a[1]));
    if (!/^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/.test(name) && !attrs.endsWith('/')) stack.push({ name, ru });
  }
  return out;
}

const fileOf = (dist, slug, en) => join(dist, en ? 'en' : '', slug === 'home' ? '' : slug, 'index.html');
const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : null);
/** Every pair of the build; a path is made of the names of the list alone, never of a word of the command line. */
const pairs = (root) => SLUGS.map((slug) => ({ slug, ru: read(fileOf(join(root, 'dist'), slug, false)), en: read(fileOf(join(root, 'dist'), slug, true)) }));
const recordOf = (root) => (existsSync(join(root, RECORD)) ? JSON.parse(readFileSync(join(root, RECORD), 'utf8')) : {});
const enPrint = (html) => print(blocks(html).join('\n'));

export function checkEn(root) {
  const out = [];
  const record = recordOf(root);
  for (const { slug, ru, en } of pairs(root)) {
    const at = slug === 'home' ? '/' : `/${slug}/`;
    if (ru === null) { out.push(`${at} is not built`); continue; }
    if (en === null) { out.push(`/en${at} is not built: every Russian page has an English one`); continue; }
    const there = sections(en);
    let pos = 0;
    for (const id of sections(ru)) {
      const next = there.indexOf(id, pos);
      if (next < 0) out.push(`/en${at} has no section «${id}» ${there.includes(id) ? 'in its place' : ''}`.trim());
      else pos = next + 1;
    }
    for (const s of unmarked(en)) out.push(`/en${at}: Russian outside lang="ru": «${s.slice(0, 80)}»`);
    const has = numbers(en);
    const lost = [...numbers(ru)].filter(([n, times]) => (has.get(n) ?? 0) < times).map(([n]) => n);
    if (lost.length) out.push(`/en${at} lacks numbers of ${at}: ${lost.join(', ')}`);
    const now = blocks(ru);
    const was = record[slug]?.ru.split(' ') ?? [];
    const fresh = now.filter((b) => !was.includes(print(b)));
    const gone = was.filter((p) => !now.some((b) => print(b) === p)).length;
    if (!record[slug]) out.push(`${at}: its English page has not been read against it; compare the two, then: node scripts/check-en.mjs --read ${slug}`);
    else if (now.map(print).join(' ') !== record[slug].ru) {
      const what = fresh.length ? `«${fresh[0].slice(0, 90)}»${fresh.length > 1 ? ` and ${fresh.length - 1} more` : ''}` : gone ? `${gone} gone` : 'the order';
      out.push(`${at} has changed and /en${at} has not been read against it since: ${what}. Bring src/pages/en/${slug === 'home' ? 'index' : slug}.astro or src/data/en/ in line, build, then: node scripts/check-en.mjs --read ${slug}`);
    }
  }
  return out;
}

/** Writes down that the English pages named are in line with the Russian ones of this build. */
export function markRead(root, slugs, same = false) {
  const record = recordOf(root);
  const refused = [];
  for (const { slug, ru, en } of pairs(root).filter((p) => slugs.includes(p.slug))) {
    if (ru === null || en === null) { refused.push(`${slug}: not built in both languages`); continue; }
    const next = { ru: blocks(ru).map(print).join(' '), en: enPrint(en) };
    if (record[slug] && record[slug].ru !== next.ru && record[slug].en === next.en && !same) {
      refused.push(`${slug}: the Russian page has changed and the English one is word for word the same; change it, or say --same if nothing had to change there`);
      continue;
    }
    record[slug] = next;
  }
  const sorted = Object.fromEntries(SLUGS.filter((s) => record[s]).map((s) => [s, record[s]]));
  writeFileSync(join(root, RECORD), `${JSON.stringify(sorted, null, 1)}\n`);
  return refused;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const root = rootOf(args);
  if (!existsSync(join(root, 'dist'))) { console.error(`FAIL no dist directory at ${join(root, 'dist')}`); process.exit(1); }
  const at = args.indexOf('--read');
  if (at >= 0) {
    const named = args.slice(at + 1).filter((a, i, xs) => !a.startsWith('--') && xs[i - 1] !== '--root');
    const unknown = named.filter((s) => !SLUGS.includes(s));
    if (!named.length || unknown.length) { console.error(`FAIL name the pages that have been read (${SLUGS.join(', ')})${unknown.length ? `; there is no ${unknown.join(', ')}` : ''}`); process.exit(2); }
    const refused = markRead(root, named, args.includes('--same'));
    for (const r of refused) console.error(`FAIL ${r}`);
    console.log(`check-en: ${named.length - refused.length} of ${named.length} pages written down as read`);
    process.exit(refused.length ? 1 : 0);
  }
  const problems = checkEn(root);
  for (const p of problems) console.error(`FAIL ${p}`);
  console.log(`check-en: ${SLUGS.length} pairs of pages, ${problems.length} problems`);
  process.exit(problems.length ? 1 : 0);
}
