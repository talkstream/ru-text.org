// Gate: dependency ceiling and speed budget of the built pages.
//  - dependencies <= 1, devDependencies <= 5, total <= 6; versions exact (no ^ ~ ranges);
//  - home page, cold cache: transfer <= 150000 B, fonts <= 64000 B, HTML+CSS gzip <= 40000 B,
//    JS gzip <= 3000 B, requests <= 12.
// Estimate from dist/, not a network trace: gzip level 9 for text, raw bytes for woff2 and for
// every other already compressed file. Fonts are counted the way a browser loads them: a
// @font-face file counts when the home page text holds a character inside its unicode-range.
// JS is counted both in the HTML (inline) and in JS gzip: a deliberate over-count. A data block (JSON-LD) is no script: nothing in it runs, and it
// is weighed with the HTML alone. LCP and CLS
// need a browser and are not measured here (Playwright is outside this gate; phase 2).
// Every built page is measured against the same limits (the worst page decides); the RU and EN
// homes are listed by name. A @font-face without unicode-range is downloaded on every page.
// Usage: node scripts/check-budget.mjs [--root DIR]
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, relative } from 'node:path';
import { walk } from './check-html.mjs';
import { rootOf } from './lib-safe.mjs';

export const LIMITS = {
  dependencies: 1, devDependencies: 5, totalDependencies: 6,
  transfer: 150_000, fonts: 64_000, htmlCss: 40_000, js: 3_000, requests: 12,
};
/** /check/ alone talks to a server: a ticket, the work for it, the answer and the words for nine refusals. The other pages keep the limit above. 3600 until 28.12.2026: the theme now answers «back» and a tab beside. */
const jsLimit = (page) => (/^(?:en\/)?check\/index\.html$/.test(page) ? 3_650 : LIMITS.js);
const EXACT = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;
const gz = (buf) => gzipSync(buf, { level: 9 }).length;

export function checkPackage(pkg) {
  const rows = [];
  const dep = Object.keys(pkg.dependencies ?? {});
  const dev = Object.keys(pkg.devDependencies ?? {});
  rows.push(['dependencies', dep.length, LIMITS.dependencies]);
  rows.push(['devDependencies', dev.length, LIMITS.devDependencies]);
  rows.push(['direct dependencies in total', dep.length + dev.length, LIMITS.totalDependencies]);
  const loose = Object.entries({ ...pkg.dependencies, ...pkg.devDependencies }).filter(([, v]) => !EXACT.test(v));
  rows.push(['versions not pinned exactly', loose.length, 0]);
  return { rows, notes: loose.map(([n, v]) => `not exact: ${n}@${v}`) };
}

function ranges(css) {
  const faces = [];
  for (const m of css.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
    const src = /url\("?([^")]+)"?\)/.exec(m[1])?.[1];
    const ur = /unicode-range:\s*([^;}]+)/.exec(m[1])?.[1];
    if (!src) continue;
    if (!ur) { faces.push({ src, ranges: null }); continue; } // no range: always downloaded
    const rs = ur.split(',').map((r) => r.trim().replace(/^U\+/i, '').split('-').map((h) => parseInt(h, 16)));
    faces.push({ src, ranges: rs.map(([a, b]) => [a, b ?? a]) });
  }
  return faces;
}

function pageText(html) {
  return html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, '\u00A0').replace(/&amp;/g, '&');
}

export function checkDist(dist, pageName = 'index.html') {
  const htmlPath = join(dist, pageName);
  if (!existsSync(htmlPath)) throw new Error(`no ${htmlPath}`);
  const html = readFileSync(htmlPath, 'utf8');
  const local = (u) => join(dist, decodeURI(u.split('?')[0].replace(/^\//, '')));
  const refs = [];
  for (const m of html.matchAll(/<link\b[^>]*>/g)) {
    const rel = /rel="([^"]*)"/.exec(m[0])?.[1] ?? '';
    const href = /href="([^"]*)"/.exec(m[0])?.[1];
    if (href?.startsWith('/') && /stylesheet|icon|preload/.test(rel)) refs.push({ rel, url: href });
  }
  for (const m of html.matchAll(/<script\b[^>]*\ssrc="([^"]*)"/g)) refs.push({ rel: 'script', url: m[1] });
  for (const m of html.matchAll(/<img\b[^>]*\ssrc="([^"]*)"/g)) refs.push({ rel: 'img', url: m[1] });

  const css = [html, ...refs.filter((r) => r.rel === 'stylesheet').map((r) => readFileSync(local(r.url), 'utf8'))].join('\n');
  const chars = new Set([...pageText(html)].map((c) => c.codePointAt(0)));
  const fonts = ranges(css).filter((f) => f.ranges === null || f.ranges.some(([a, b]) => [...chars].some((c) => c >= a && c <= b)));
  const fontFiles = [...new Set(fonts.map((f) => f.src).concat(refs.filter((r) => r.rel === 'preload' && r.url.endsWith('.woff2')).map((r) => r.url)))];
  const fontBytes = fontFiles.reduce((s, u) => s + readFileSync(local(u)).length, 0);

  const extCss = refs.filter((r) => r.rel === 'stylesheet').reduce((s, r) => s + gz(readFileSync(local(r.url))), 0);
  const htmlGz = gz(Buffer.from(html));
  const inlineJs = [...html.matchAll(/<script\b(?![^>]*\s(?:src=|type="application\/(?:[a-z]+\+)?json"))[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
  const extJs = refs.filter((r) => r.rel === 'script').reduce((s, r) => s + gz(readFileSync(local(r.url))), 0);
  const jsGz = (inlineJs.trim() ? gz(Buffer.from(inlineJs)) : 0) + extJs;
  const others = refs.filter((r) => ['img', 'icon'].includes(r.rel)).reduce((s, r) => {
    const f = local(r.url);
    return s + (existsSync(f) ? (/\.(svg|css|js|html)$/.test(f) ? gz(readFileSync(f)) : readFileSync(f).length) : 0);
  }, 0);
  const requests = 1 + new Set(refs.filter((r) => r.rel !== 'preload').map((r) => r.url)).size + fontFiles.filter((u) => !refs.some((r) => r.url === u)).length;
  const transfer = htmlGz + extCss + extJs + fontBytes + others;
  const rows = [
    ['transfer, bytes', transfer, LIMITS.transfer],
    ['of it fonts, bytes', fontBytes, LIMITS.fonts],
    ['HTML + CSS gzip, bytes', htmlGz + extCss, LIMITS.htmlCss],
    ['JS gzip, bytes', jsGz, jsLimit(pageName)],
    ['requests', requests, LIMITS.requests],
  ];
  return { rows, notes: [`font files counted: ${fontFiles.length}, of ${ranges(css).length} @font-face rules`] };
}

export function report(all) {
  let bad = 0;
  console.log('metric'.padEnd(52) + 'value'.padStart(10) + 'limit'.padStart(10));
  for (const [name, value, limit] of all.rows) {
    const red = value > limit;
    if (red) bad++;
    console.log(name.padEnd(52) + String(value).padStart(10) + String(limit).padStart(10) + (red ? '  FAIL' : ''));
  }
  for (const n of all.notes) console.log(`note: ${n}`);
  return bad;
}

export function checkAllPages(dist) {
  const pages = walk(dist).filter((f) => f.endsWith('.html')).map((f) => relative(dist, f));
  if (pages.length === 0) throw new Error('dist holds no HTML');
  const worst = new Map();
  const notes = [];
  for (const page of pages) {
    const r = checkDist(dist, page);
    for (const [name, value, limit] of r.rows) {
      const w = worst.get(name);
      // The nearest to its own limit: a page with a wider one must not hide another that is over the common one.
      if (!w || value / limit > w.value / w.limit) worst.set(name, { value, limit, page });
    }
    if (page === 'index.html' || page === 'en/index.html') notes.push(`${page}: ${r.rows.map(([n, v]) => `${n} ${v}`).join('; ')}`);
  }
  const rows = [...worst].map(([name, w]) => [`${name} [worst: ${w.page}]`, w.value, w.limit]);
  return { rows, notes: [`${pages.length} pages measured`, ...notes] };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const root = rootOf(args);
  const pkg = checkPackage(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')));
  const dist = checkAllPages(join(root, 'dist'));
  const bad = report({ rows: [...pkg.rows, ...dist.rows], notes: [...pkg.notes, ...dist.notes] });
  console.log(bad ? `check-budget: ${bad} over the limit` : 'check-budget: ok');
  process.exit(bad ? 1 : 0);
}
