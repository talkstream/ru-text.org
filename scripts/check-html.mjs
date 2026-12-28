// Gate: structural validity of dist/**/*.html. This is NOT the W3C validator (no dependency is
// allowed for it): it catches what the Rust compiler no longer repairs and what the hosting cannot
// fix. Per page: balanced tags, a small content model (block inside <p>, self-closing non-void
// elements), one <h1>, <title>, lang, charset, viewport, unique ids, alt on images, no inline event
// handlers or javascript: URLs, the CSP <meta> present with a hash for every inline <script> and
// <style> body. Per site: every internal href/src and every CSS url() resolves to a file in dist/
// with the deployment base prefix, and every #fragment resolves to an id on the target page. The address in
// a <meta content> (og:image, twitter:image, og:url, any content that is a site path or an address) is
// checked the same way, so a social card cannot point at a file that is not in dist/. Indexing: a preview
// build (SITE_PREVIEW=1, or an origin other than https://ru-text.org) carries noindex on every page; the
// real build carries it on a page without a canonical link and on no page that has one.
// Usage: node scripts/check-html.mjs [--root DIR]
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { rootOf } from './lib-safe.mjs';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style']);
// Elements whose content model is phrasing content: a block element inside is invalid.
const PHRASING_ONLY = new Set(['span', 'em', 'strong', 'b', 'i', 'u', 's', 'small', 'abbr', 'cite', 'q', 'sub', 'sup', 'mark', 'label', 'kbd', 'samp', 'code', 'dfn', 'var', 'time', 'bdi', 'bdo']);
const BLOCK = new Set(['address', 'article', 'aside', 'blockquote', 'details', 'div', 'dl', 'fieldset', 'figure', 'footer', 'form',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'ul']);

export function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]);
}

const sha = (body) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`;

/** Parses one page: problems found inside the page, plus the ids and references it holds. */
export function analyze(html) {
  const problems = [];
  const stack = [];
  const ids = new Set();
  const refs = []; // {attr, url, tag}
  const inline = []; // {kind, body}
  const cssUrls = [];
  let h1 = 0;
  let csp = '';
  let canonical = '';
  let noindex = false;
  const tag = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let m;
  while ((m = tag.exec(html))) {
    if (m[0].startsWith('<!--')) continue;
    const [, close, rawName, attrs] = m;
    const name = rawName.toLowerCase();
    if (close) {
      if (VOID.has(name)) { problems.push(`stray </${name}>`); continue; }
      const top = stack.pop();
      if (top !== name) { problems.push(`</${name}> closes <${top ?? 'nothing'}>`); stack.length = 0; }
      continue;
    }
    if (name === 'h1') h1++;
    for (const id of attrs.matchAll(/\sid=("([^"]*)"|'([^']*)')/g)) {
      const v = id[2] ?? id[3];
      if (ids.has(v)) problems.push(`duplicate id «${v}»`);
      ids.add(v);
    }
    if (/\sstyle=/.test(attrs)) problems.push(`style attribute on <${name}> (a hash policy cannot allow it)`);
    for (const ev of attrs.matchAll(/\s(on[a-z]+)=/gi)) problems.push(`event-handler attribute ${ev[1]} on <${name}>`);
    if (/\s(?:href|src|action)\s*=\s*"?\s*javascript:/i.test(attrs)) problems.push(`javascript: URL on <${name}>`);
    if (name === 'img' && !/\salt=/.test(attrs)) problems.push('<img> without alt');
    if (name === 'meta' && /http-equiv="content-security-policy"/i.test(attrs)) csp = /content="([^"]*)"/.exec(attrs)?.[1] ?? '';
    if (name === 'meta') {
      const content = /\scontent="([^"]*)"/.exec(attrs)?.[1];
      if (/\sname="robots"/.test(attrs) && /noindex/i.test(content ?? '')) noindex = true;
      // A content that is one address or one site path (no spaces) names a file or a page; prose never matches.
      if (content && /^(https?:\/\/\S+|\/[^\s]*)$/.test(content) && !/http-equiv=/.test(attrs)) refs.push({ tag: 'meta', url: content });
    }
    const href = /\shref="([^"]*)"/.exec(attrs)?.[1];
    const src = /\ssrc="([^"]*)"/.exec(attrs)?.[1];
    if (name === 'a' && (href === undefined || href === '')) problems.push('<a> without href');
    const rel = /\srel="([^"]*)"/.exec(attrs)?.[1] ?? '';
    if (name === 'link' && /(^|\s)canonical(\s|$)/.test(rel) && href) canonical = href;
    if (href !== undefined && href !== '' && (name === 'a' || (name === 'link' && /stylesheet|icon|preload|canonical|alternate/.test(rel)))) refs.push({ tag: name, url: href });
    if (src !== undefined && ['img', 'script', 'source', 'video', 'audio', 'track'].includes(name)) refs.push({ tag: name, url: src });
    const poster = /\sposter="([^"]*)"/.exec(attrs)?.[1];
    if (poster) refs.push({ tag: name, url: poster });
    const srcset = /\ssrcset="([^"]*)"/.exec(attrs)?.[1];
    if (srcset && ['img', 'source'].includes(name)) {
      for (const cand of srcset.split(',')) { const u = cand.trim().split(/\s+/)[0]; if (u) refs.push({ tag: name, url: u }); }
    }
    const selfClosed = /\/\s*$/.test(attrs);
    if (BLOCK.has(name) && stack.includes('p')) problems.push(`block element <${name}> inside <p>`);
    const phrasing = stack.find((n) => PHRASING_ONLY.has(n));
    if (BLOCK.has(name) && phrasing) problems.push(`block element <${name}> inside phrasing element <${phrasing}>`);
    if (selfClosed && !VOID.has(name) && !stack.includes('svg') && name !== 'svg') problems.push(`self-closing non-void element <${name}/>`);
    if (VOID.has(name) || selfClosed) continue;
    if (RAW.has(name)) {
      const end = html.indexOf(`</${name}`, tag.lastIndex);
      if (end < 0) { problems.push(`<${name}> is not closed`); break; }
      const body = html.slice(tag.lastIndex, end);
      if (name === 'script' && !src && body.trim()) inline.push({ kind: 'script', body });
      if (name === 'style') {
        inline.push({ kind: 'style', body });
        for (const u of body.matchAll(/url\(\s*"?'?([^)"']+)"?'?\s*\)/g)) cssUrls.push(u[1]);
      }
      tag.lastIndex = end + `</${name}>`.length;
      continue;
    }
    stack.push(name);
  }
  if (stack.length) problems.push(`unclosed: ${stack.join(' > ')}`);
  if (!/<html[^>]*\slang="[a-z-]+"/.test(html)) problems.push('<html> without lang');
  if (!/<meta charset="utf-8"/i.test(html)) problems.push('no <meta charset="utf-8">');
  if (!/<meta name="viewport"/.test(html)) problems.push('no viewport meta');
  if (!/<title>[^<]+<\/title>/.test(html)) problems.push('empty or missing <title>');
  if (h1 !== 1) problems.push(`${h1} <h1> elements, expected 1`);
  // An entity escaped twice is read by a visitor as «&nbsp;»: a text of a component was written as markup.
  const shown = /&amp;(?:#\d+|#x[\da-f]+|[a-z]+);/i.exec(html);
  if (shown) problems.push(`an entity is shown as text: «${html.slice(Math.max(0, shown.index - 20), shown.index + shown[0].length)}»`);
  // Without its ampersand an entity is a word on the page: a replacement by hand has once left «nbsp;» in the middle of a sentence.
  const bare = /(?<![&\w])(?:nbsp|#8239|#160|laquo|raquo|mdash);/i.exec(html);
  if (bare) problems.push(`a broken entity is shown as text: «${html.slice(Math.max(0, bare.index - 20), bare.index + bare[0].length)}»`);
  if (!csp) problems.push('no Content-Security-Policy <meta> (security.csp must be on for every page)');
  for (const { kind, body } of inline) {
    if (!csp.includes(sha(body))) problems.push(`inline <${kind}> ${sha(body)} is not in the page's CSP (it would be blocked)`);
  }
  return { problems, ids, refs, cssUrls, canonical, noindex };
}

/** Where an internal URL points inside dist/, or a problem text. */
export function resolveInternal(url, base, dist, origin = '') {
  if (origin && (url === origin || url.startsWith(`${origin}/`))) url = url.slice(origin.length) || '/'; // the site's own origin
  if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(url)) return null; // external, protocol-relative or same-page fragment
  if (!url.startsWith('/')) return { problem: `relative URL «${url}» (all internal URLs are root-relative with the base)` };
  if (!url.startsWith(base)) return { problem: `internal URL «${url}» lacks the base prefix «${base}»` };
  const [pathAndQuery, fragment] = url.slice(base.length).split('#');
  const path = decodeURI(pathAndQuery.split('?')[0]);
  const file = path === '' || path.endsWith('/') ? join(dist, path, 'index.html') : join(dist, path);
  return { file, fragment };
}

/** True for the build that is indexed: the real address and no SITE_PREVIEW. */
export const isProductionBuild = (origin, env = process.env) => origin === 'https://ru-text.org' && env.SITE_PREVIEW !== '1';

export function checkSite(dist, base, origin = '', production = isProductionBuild(origin)) {
  const out = [];
  const pages = walk(dist).filter((f) => f.endsWith('.html'));
  const data = new Map(pages.map((f) => [f, analyze(readFileSync(f, 'utf8'))]));
  for (const [f, a] of data) {
    const name = relative(dist, f);
    for (const p of a.problems) out.push(`${name}: ${p}`);
    if (!production && !a.noindex) out.push(`${name}: a preview build must carry <meta name="robots" content="noindex"> on every page`);
    if (production && a.noindex && a.canonical) out.push(`${name}: noindex on a page that has a canonical link (an indexable page must not be noindex)`);
    if (production && !a.noindex && !a.canonical) out.push(`${name}: no canonical link and no noindex: a page is either indexable or kept out`);
    const targets = [...a.refs.map((r) => r.url), ...a.cssUrls];
    for (const url of targets) {
      const r = resolveInternal(url, base, dist, origin);
      if (!r) continue;
      if (r.problem) { out.push(`${name}: ${r.problem}`); continue; }
      if (!existsSync(r.file) || !statSync(r.file).isFile()) { out.push(`${name}: ${url} does not resolve to a file in dist`); continue; }
      if (r.fragment && r.file.endsWith('.html') && !(data.get(r.file) ?? analyze(readFileSync(r.file, 'utf8'))).ids.has(r.fragment)) {
        out.push(`${name}: fragment #${r.fragment} of ${url} has no matching id`);
      }
    }
    for (const r of a.refs) {
      if (r.url.startsWith('#') && r.url.length > 1 && !a.ids.has(r.url.slice(1))) out.push(`${name}: fragment ${r.url} has no matching id on the page`);
    }
  }
  for (const css of walk(dist).filter((f) => f.endsWith('.css'))) {
    for (const u of readFileSync(css, 'utf8').matchAll(/url\(\s*"?'?([^)"']+)"?'?\s*\)/g)) {
      const r = resolveInternal(u[1], base, dist, origin);
      if (r?.problem) out.push(`${relative(dist, css)}: ${r.problem}`);
      else if (r && !existsSync(r.file)) out.push(`${relative(dist, css)}: ${u[1]} does not resolve to a file in dist`);
    }
  }
  return { pages: pages.length, problems: out };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const root = rootOf(args);
  const dist = join(root, 'dist');
  const base = (process.env.SITE_BASE || '/').replace(/\/?$/, '/');
  if (!existsSync(dist) || !statSync(dist).isDirectory()) { console.error(`FAIL no dist directory at ${dist}`); process.exit(1); }
  const origin = new URL(process.env.SITE_URL || 'https://ru-text.org').origin;
  const { pages, problems } = checkSite(dist, base, origin);
  if (pages === 0) { console.error('FAIL dist holds no HTML'); process.exit(1); }
  for (const p of problems) console.error(`FAIL ${p}`);
  console.log(`check-html: ${pages} pages, ${problems.length} problems`);
  process.exit(problems.length ? 1 : 0);
}
