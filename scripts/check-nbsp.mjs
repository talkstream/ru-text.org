// Gate: DETECTOR only. It fails the build when a Russian text of this repository's own built pages
// (dist/**/*.html, the text a reader sees; run it after the build) holds a plain space
// where U+00A0 is required by the typography rules:
//   R30  a one-letter word (в к с о у и а я) followed by a plain space;
//   R36  a number, a plain space and a unit (кг км см мм мин КБ МБ ГБ ₽ руб.);
//   dash a plain space before an em dash.
// The built pages are read as text (tags removed, block tags become line breaks), so a one-letter
// word before a tag, an expression or a line break is seen too.
// Exemption, explicit and counted: text inside <pre>, <code>, <kbd>, <samp> and inside an element
// marked data-nbsp-exempt="example" or ="plugin" is verbatim by design (plugin text and wrong-on-purpose
// examples may not be rewritten); any other value of the attribute is itself a violation.
// It writes nothing and corrects nothing: a transformer would belong to the private side.
// Texts are written with U+00A0 by code point: `&nbsp;` in markup, `\u00A0` in strings.
// Usage: node scripts/check-nbsp.mjs [--root DIR]
import { readFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { walk } from './check-html.mjs';
import { rootOf } from './lib-safe.mjs';

const RULES = [
  ['R30 one-letter word + plain space', /(?<![\p{L}\p{N}])[вксоуиая] (?=[\p{L}\p{N}«"„(])/iu],
  ['R36 number + plain space + unit', /\d (?:кг|км|см|мм|мин|КБ|МБ|ГБ|₽|руб\.?)(?![\p{L}])/u],
  ['plain space before an em dash', / —/u],
];
const CYRILLIC = /\p{Script=Cyrillic}/u;

export function scanNbsp(text) {
  const hits = [];
  text.split('\n').forEach((line, i) => {
    if (!CYRILLIC.test(line)) return;
    for (const [label, re] of RULES) {
      const m = re.exec(line);
      if (m) hits.push({ line: i + 1, col: m.index + 1, label, context: line.slice(Math.max(0, m.index - 12), m.index + 20).trim() });
    }
  });
  return hits;
}

const BLOCK_NAMES = new Set(['address', 'article', 'aside', 'blockquote', 'body', 'br', 'dd', 'details', 'div', 'dl', 'dt', 'figure', 'footer', 'form',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'head', 'header', 'hr', 'html', 'li', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'td', 'th', 'title', 'tr', 'ul']);
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
// Text of these is shown verbatim by design: code-like elements, and regions the author marks.
const EXEMPT_ELEMENTS = new Set(['pre', 'code', 'kbd', 'samp']);
export const EXEMPT_VALUES = new Set(['example', 'plugin']);

const decode = (t) => t.replace(/&nbsp;|&#160;|&#xa0;/gi, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

/**
 * The text of a built page as a reader sees it; plain spaces and U+00A0 stay distinguishable.
 * Text inside <pre>, <code>, <kbd>, <samp> and inside an element marked data-nbsp-exempt="example"
 * (a deliberately wrong «before» sample) or "plugin" (a region rendered verbatim from a plugin file)
 * is left out and only counted, so an over-broad exemption shows up as a number.
 */
export function pageText(html) {
  const src = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  const tag = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let text = '';
  let exempt = 0;
  const bad = [];
  const stack = [];
  let exemptAt = -1; // stack depth at which the exempt region started
  const add = (chunk) => {
    const t = decode(chunk.replace(/[ \t\r\n]+/g, ' '));
    if (exemptAt >= 0) exempt += t.trim().length; else text += t;
  };
  let last = 0;
  let m;
  while ((m = tag.exec(src))) {
    add(src.slice(last, m.index));
    last = tag.lastIndex;
    const [, close, rawName, attrs] = m;
    const name = rawName.toLowerCase();
    if (BLOCK_NAMES.has(name)) text += '\n';
    if (close) {
      const at = stack.lastIndexOf(name);
      if (at >= 0) stack.length = at;
      if (exemptAt >= 0 && stack.length <= exemptAt) exemptAt = -1;
      continue;
    }
    if (VOID.has(name) || /\/\s*$/.test(attrs)) continue;
    stack.push(name);
    const mark = /\sdata-nbsp-exempt(?:="([^"]*)")?/.exec(attrs);
    if (mark && !EXEMPT_VALUES.has(mark[1] ?? '')) bad.push(`unknown data-nbsp-exempt value «${mark[1] ?? ''}» on <${name}> (allowed: ${[...EXEMPT_VALUES].join(', ')})`);
    if (exemptAt < 0 && ((mark && EXEMPT_VALUES.has(mark[1] ?? '')) || EXEMPT_ELEMENTS.has(name))) exemptAt = stack.length - 1;
  }
  add(src.slice(last));
  return { text: text.replace(/ +/g, ' ').replace(/\n /g, '\n'), exempt, bad };
}

export function scanTree(root) {
  const found = [];
  const exempted = [];
  const dist = join(root, 'dist');
  if (!existsSync(dist)) throw new Error('no dist/: the gate reads the built pages, run the build first');
  const pages = walk(dist).filter((p) => p.endsWith('.html'));
  for (const f of pages) {
    const { text, exempt, bad } = pageText(readFileSync(f, 'utf8'));
    const file = relative(root, f);
    for (const b of bad) found.push({ file, line: 0, col: 0, label: b, context: '' });
    for (const h of scanNbsp(text)) found.push({ file, ...h });
    if (exempt) exempted.push({ file, exempt });
  }
  if (pages.length === 0) throw new Error('dist/ holds no HTML pages');
  return { found, pages: pages.length, exempted };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = rootOf(process.argv.slice(2));
  let result;
  try { result = scanTree(root); } catch (e) { console.error(`FAIL ${e.message}`); process.exit(1); }
  const { found, pages, exempted } = result;
  for (const h of found) console.error(`FAIL ${h.file}:${h.line}:${h.col}: ${h.label}: «${h.context}»`);
  for (const e of exempted) console.log(`exempted: ${e.file}: ${e.exempt} characters`);
  console.log(`check-nbsp: ${pages} built pages, ${found.length} violations, ${exempted.reduce((n, e) => n + e.exempt, 0)} characters exempted in ${exempted.length} pages`);
  process.exit(found.length ? 1 : 0);
}
