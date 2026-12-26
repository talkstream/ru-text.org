// Gate: text that a page takes from the plugin's files stays the same text.
//   1. every sentence of src/lib/quotes.ts is in its plugin file and on its built page;
//   2. the install phrase of src/lib/copy.ts is in the plugin's README, on the home page and on /install/, the one-line instruction in the README
//      and on /how/, the names of the platforms on /install/, the areas with their lines on /rules/, and each line in the README;
//   3. the thought of the site (src/lib/pages.ts) stands on every Russian page, word for word;
//   4. no Russian page tells how its author looked, tried and doubted. A page answers: an unknown becomes an advice, a date says «данные на», a source is a link (SELF below).
// A <wbr> break opportunity is not a space, nor is an inline <span> (the unbroken «ru-text» is one). Texts are compared without markup, no-break spaces, case and the dash; run it after the build.
// Usage: node scripts/check-copy.mjs [--root DIR]   (the plugin repository: PLUGIN_DIR, default ./plugin-src)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { rootOf } from './lib-safe.mjs';
import { QUOTES } from '../src/lib/quotes.ts';
import { PHRASE, LINE, PLATFORM_LABELS, AREAS } from '../src/lib/copy.ts';
import { PAGES, THOUGHT } from '../src/lib/pages.ts';

const ENTITIES = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
/** Plain text of an HTML or Markdown source, comparable across the two. */
export function flat(text, html = false) {
  let t = html ? text.replace(/<wbr\s*\/?>/gi, '').replace(/<\/?span\b[^>]*>/gi, '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (m) => ENTITIES[m]) : text;
  t = t.replace(/[`*_]/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  return t.replace(/[  ]/g, ' ').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim().toLowerCase();
}

/** Words of an author about his own work. `but` is what may stand: the name of the list the skill itself gives. The marks of what waits for a release
 * (class «pending») and the texts taken whole from the plugin (class «prose») are not read. Each `red` is a phrase the site has said. */
export const SELF = [
  { label: 'не нашли', re: /не (?:нашли|нашлось|удалось найти)(?! сво)/, red: 'Явного запрета не нашли' },
  { label: 'нашли о себе', re: /(?<!не )(?:мы нашли|нашли (?:на|в|у) |удалось найти)/, red: 'Вот что мы нашли на этих страницах' },
  { label: 'не проверен', re: /не (?:провер(?:ен[аоы]?|ял[аи]?)|тестировал[аи]?)(?![а-яё])/, but: /«не проверено»/g, red: 'Установка не проверена' },
  { label: 'проверено запуском', re: /провер[а-яё]+ запуском|выполнен[аоы]? \d+ [а-я]+ \d{4}/, red: 'Проверено запуском 25 декабря 2026 года' },
  { label: 'по документации', re: /по документации|документация не говорит|так написано в документации/, red: 'По документации 25 декабря 2026 года' },
  { label: 'вживую', re: /вживую/, red: 'Установку проверили вживую' },
  { label: 'страницы открыты', re: /страниц[аы] открыт[аы] (?:\d|не |с )/, red: 'Страницы открыты 25 декабря 2026 года' },
  { label: 'собрано', re: /(?<![а-яё])собран[аоы]?(?![а-яё])/, red: 'Здесь собрано, что о России пишут сами сервисы' },
  { label: 'придуман для примера', re: /придуман[аоы]? для примера/, red: 'Пост придуман для примера' },
  { label: 'взяты из документации', re: /взят[аоы]? из (?:документации|задачи)/, red: 'Пути к папкам взяты из документации' },
  { label: 'как мы проверяли', re: /как (?:мы )?(?:это )?(?:мы )?(?:проверено|проверяли|проверяем|меряем|измеряем)|как проверен /, red: 'Как это проверено' },
];
/** What a reader of a page sees and hears: its title and description, the text, the labels for a screen reader. */
export function seen(html) {
  const head = [...html.matchAll(/<title>([^<]*)|<meta (?:name|property)="[^"]*(?:description|title)" content="([^"]*)/g)].map((m) => m[1] ?? m[2]);
  const labels = [...html.matchAll(/\b(?:aria-label|alt|title)="([^"]*)"/g)].map((m) => m[1]);
  const body = html.replace(/^[\s\S]*?<body[^>]*>/, '').replace(/<(\w+)[^>]*class="[^"]*\bpending\b[^"]*"[^>]*>[\s\S]*?<\/\1>/g, ' ').replace(/<div class="prose"[\s\S]*?<\/div>/g, ' ');
  return flat([...head, ...labels, body].join(' <p>'), true);
}
export function selfTalk(html, rules = SELF) {
  const text = seen(html);
  return rules.flatMap(({ label, re, but }) => {
    const t = but ? text.replace(but, ' ') : text;
    const at = t.search(re);
    return at < 0 ? [] : [`«${label}»: …${t.slice(Math.max(0, at - 30), at + 50)}…`];
  });
}
const russianPages = (dist, dir = '') => readdirSync(join(dist, dir), { withFileTypes: true }).flatMap((e) => {
  const at = join(dir, e.name);
  if (e.isDirectory()) return dir === '' && e.name === 'en' ? [] : russianPages(dist, at);
  return e.name.endsWith('.html') ? [at] : [];
});

export function checkCopy(dist, pluginDir) {
  const out = [];
  const readme = flat(readFileSync(join(pluginDir, 'README.md'), 'utf8'));
  const pageOf = (p) => {
    const f = join(dist, p, 'index.html');
    return existsSync(f) ? flat(readFileSync(f, 'utf8'), true) : null;
  };
  for (const q of QUOTES) {
    const want = flat(q.text);
    const src = flat(readFileSync(join(pluginDir, q.file), 'utf8'));
    if (!src.includes(want)) out.push(`${q.file} no longer says «${q.text.slice(0, 60)}…» (quoted on /${q.page}/)`);
    const page = pageOf(q.page);
    if (page === null) out.push(`/${q.page}/ is not built`);
    else if (!page.includes(want)) out.push(`/${q.page}/ does not carry «${q.text.slice(0, 60)}…»`);
  }
  const carries = (page, what, text) => {
    const html = pageOf(page);
    if (html === null) out.push(`/${page} is not built`);
    else if (!html.includes(flat(text))) out.push(`/${page} does not carry ${what}`);
  };
  if (!readme.includes(flat(PHRASE))) out.push('the install phrase of copy.ts is not in README.md');
  if (!readme.includes(flat(LINE))) out.push('the one-line instruction of copy.ts is not in README.md');
  for (const page of ['', 'install']) carries(page, 'the install phrase', PHRASE);
  carries('how', 'the one-line instruction', LINE);
  for (const [id, label] of Object.entries(PLATFORM_LABELS)) carries('install', `the platform «${label}» (${id})`, label);
  for (const [id, name, line] of AREAS) {
    carries('rules', `the area «${name}» (${id}) as copy.ts has it`, name);
    carries('rules', `the line of the area «${name}» (${id})`, line);
    if (id !== 'machine' && !readme.includes(flat(line).replace(/\.$/, ''))) out.push(`README.md does not carry the area line of «${name}»`);
  }
  for (const page of ['', ...PAGES.map((p) => p.slug)]) carries(page, 'the thought of the site', THOUGHT);
  for (const f of russianPages(dist)) for (const hit of selfTalk(readFileSync(join(dist, f), 'utf8'))) out.push(`/${f.replace(/index\.html$/, '')} speaks of its own work, ${hit}`);
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = rootOf(process.argv.slice(2));
  const dist = join(root, 'dist');
  const plugin = process.env.PLUGIN_DIR ?? join(root, 'plugin-src');
  if (!existsSync(dist)) { console.error(`FAIL no dist directory at ${dist}`); process.exit(1); }
  const problems = checkCopy(dist, plugin);
  for (const p of problems) console.error(`FAIL ${p}`);
  console.log(`check-copy: ${QUOTES.length} quotes, ${problems.length} problems`);
  process.exit(problems.length ? 1 : 0);
}
