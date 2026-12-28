// Gate: what a page may speak to. The site has one counter (src/lib/tally.ts); nothing else on a page comes from another site or opens a connection.
//   1. nothing is loaded from another site: no script, style, picture, frame or font, and no hint to connect to one (preconnect, dns-prefetch);
//   2. a script opens no connection but the one of the counter, navigator.sendBeacon to the address on <body>; the only addresses it holds are the
//      beginnings of the links it counts (LEAVING);
//   3. the address stands on every page the contract names (src/data/tally.json), or, in a build for showing and in a preview, on none; it is the
//      address of the counter and no other;
//   4. the policy of a page (connect-src) lets out exactly that address, or nothing, and it has every line of NEVER;
//   5. the markup itself sends nothing: no form with an address, no `ping`, no handler in an attribute, no page that leaves by itself.
// ⚠ It reads what we write by mistake. An address in pieces of a string it does not see: such a request is stopped by the policy, all but one — a page that
// goes to another address itself (`location`), for which a policy has no word.
// Usage: node scripts/check-tally.mjs [--root DIR]
import { existsSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { walk } from './check-html.mjs';
import { rootOf } from './lib-safe.mjs';
import { LEAVING } from '../src/lib/tally-client.ts';
import { NEVER, TALLY, TALLY_ADDRESS, connectSrc } from '../src/lib/tally.ts';

const OUTSIDE = /^\s*(?:[a-z][a-z0-9+.-]*:)?\/\//i;
const LOADS = /^(?:stylesheet|icon|shortcut|apple-touch-icon|mask-icon|preload|modulepreload|prefetch|prerender|preconnect|dns-prefetch|manifest)$/i;
const attr = (attrs, name) => new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(attrs)?.slice(1).find((v) => v !== undefined);

const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;

/** What a script must not hold: a way to open a connection, a script fetched while it runs, an address. */
export function scriptProblems(js) {
  const out = [];
  for (const m of js.matchAll(/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|WebTransport|RTCPeerConnection|importScripts|Worker|SharedWorker|Image)\b|\bimport\s*\(/g)) out.push(`a script opens a connection: ${m[0]}`);
  const beacons = js.match(/\bsendBeacon\b/g)?.length ?? 0;
  if (beacons > 1) out.push(`${beacons} calls of sendBeacon; the counter has one`);
  const known = LEAVING.map(([start]) => start);
  for (const m of js.matchAll(/(?:https?:)?\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+[^\s"'`)]*/gi)) if (!known.includes(m[0])) out.push(`an address in a script: ${m[0]}`);
  return out;
}

export function pageProblems(html) {
  const out = [];
  // Tags are looked for in the markup alone: in a script `i<n;` begins one too.
  const markup = html.replace(/<!--[\s\S]*?-->/g, '').replace(SCRIPT, '<script$1></script>');
  for (const [, name, attrs] of markup.matchAll(/<([a-z][a-z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/gi)) {
    const urls = [];
    if (/^link$/i.test(name)) { if ((attr(attrs, 'rel') ?? '').split(/\s+/).some((r) => LOADS.test(r))) urls.push(attr(attrs, 'href')); }
    else if (!/^(a|area|meta|base)$/i.test(name)) urls.push(attr(attrs, 'src'), attr(attrs, 'poster'), attr(attrs, 'data'), attr(attrs, 'href'), ...(attr(attrs, 'srcset') ?? '').split(','));
    for (const sends of ['action', 'formaction', 'ping']) if (attr(attrs, sends) !== undefined) out.push(`<${name.toLowerCase()}> sends by itself: ${sends}`);
    const handler = /\s(on[a-z]+)\s*=/i.exec(attrs.replace(/"[^"]*"|'[^']*'/g, '""'))?.[1];
    if (handler) out.push(`<${name.toLowerCase()}> has a handler in the markup: ${handler}`);
    if (/^meta$/i.test(name) && /^refresh$/i.test(attr(attrs, 'http-equiv') ?? '')) out.push('the page leaves by itself: meta refresh');
    for (const url of urls) if (url && OUTSIDE.test(url)) out.push(`<${name.toLowerCase()}> is loaded from another site: ${url.trim().slice(0, 80)}`);
  }
  for (const [, , css] of html.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi)) out.push(...cssProblems(css));
  for (const [, attrs, js] of html.matchAll(SCRIPT)) if (attr(attrs, 'type') !== 'application/ld+json') out.push(...scriptProblems(js));
  return out;
}
const cssProblems = (css) => [...css.matchAll(/url\(\s*["']?([^"')]+)|@import\s+["']([^"']+)/gi)].map((m) => m[1] ?? m[2]).filter((u) => OUTSIDE.test(u)).map((u) => `a style is loaded from another site: ${u}`);

/** What the contract calls the page of a file: «en/rules/index.html» is `rules`, «404.html» is `404`. */
const pageOf = (file) => file.split(sep).join('/').replace(/^en\//, '').replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '') || 'home';

export function checkTally(dist) {
  const out = [];
  const files = walk(dist);
  const pages = files.filter((f) => f.endsWith('.html')).map((f) => { const html = readFileSync(f, 'utf8'); return { file: relative(dist, f), html, address: /<body\b[^>]*\sdata-tally="([^"]*)"/.exec(html)?.[1] }; });
  if (!pages.length) throw new Error('dist holds no HTML');
  const on = pages.some((p) => p.address !== undefined);
  for (const { file, html, address } of pages) {
    const wanted = on && TALLY.page.includes(pageOf(file)) ? TALLY_ADDRESS : undefined;
    if (address !== wanted) out.push(`${file}: the address of the counter is ${address ?? 'missing'}, expected ${wanted ?? 'none'}`);
    const lines = /http-equiv="content-security-policy" content="([^"]*)"/i.exec(html)?.[1].split(';').map((d) => d.trim()) ?? [];
    const policy = lines.filter((d) => d.startsWith('connect-src'));
    for (const never of NEVER) if (!lines.includes(never)) out.push(`${file}: the policy of the page lacks «${never}»`);
    if (policy.join('; ') !== connectSrc(wanted)) out.push(`${file}: the policy of the page says «${policy.join('; ') || 'nothing of connections'}», expected «${connectSrc(wanted)}»`);
    for (const p of pageProblems(html)) out.push(`${file}: ${p}`);
  }
  for (const f of files.filter((n) => /\.m?js$/.test(n))) for (const p of scriptProblems(readFileSync(f, 'utf8'))) out.push(`${relative(dist, f)}: ${p}`);
  for (const f of files.filter((n) => n.endsWith('.css'))) for (const p of cssProblems(readFileSync(f, 'utf8'))) out.push(`${relative(dist, f)}: ${p}`);
  return { problems: out, pages: pages.length, on: pages.filter((p) => p.address).length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dist = join(rootOf(process.argv.slice(2)), 'dist');
  if (!existsSync(dist)) { console.error(`FAIL no dist directory at ${dist}`); process.exit(1); }
  const { problems, pages, on } = checkTally(dist);
  for (const p of problems) console.error(`FAIL ${p}`);
  console.log(`check-tally: ${pages} pages, ${on ? `the counter on ${on}` : 'no counter: not a release build'}, ${problems.length} problems`);
  process.exit(problems.length ? 1 : 0);
}
