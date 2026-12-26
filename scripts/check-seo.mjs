// Gate: the files that tell crawlers and agents what the site holds, checked against the built pages.
//   robots.txt   exists; no group of any crawler closes a path (Disallow with a value): the site closes nothing,
//                because a page kept out of the index says so itself, and a crawler that cannot fetch it cannot
//                read that; the `Sitemap:` line is origin + base + sitemap.xml.
//   sitemap.xml  parses; the <loc> set equals the set of canonical links of the indexable pages of dist/ (no
//                page with noindex, no loc twice); every <lastmod> is a W3C date; no <priority>, no <changefreq>;
//                every xhtml:link alternate is the canonical link of a page.
//   llms.txt     the first line is an H1; every link into the site resolves to a file in dist/; the only other
//                addresses are the plugin's repository and its ChatGPT card.
// Usage: node scripts/check-seo.mjs [--root DIR]
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { analyze, walk, resolveInternal } from './check-html.mjs';
import { rootOf } from './lib-safe.mjs';

const OUTSIDE = [/^https:\/\/github\.com\/talkstream\/ru-text(\/|$)/, /^https:\/\/chatgpt\.com\/plugins\/plugins_[0-9a-f]+$/];

/** The groups of a robots.txt: the user agents and the rules of each. */
export function robotsGroups(text) {
  const groups = [];
  let cur = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    if (!line) { cur = null; continue; }
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    if (key === 'user-agent') {
      if (!cur || cur.rules.length) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(m[2]);
    } else if (cur) cur.rules.push([key, m[2]]);
  }
  return groups;
}

export function checkSeo(dist, base, origin) {
  const out = [];
  const siteRoot = `${origin}${base.replace(/\/$/, '')}`;
  const pages = walk(dist).filter((f) => f.endsWith('.html')).map((f) => ({ f, ...analyze(readFileSync(f, 'utf8')) }));
  const indexable = pages.filter((p) => p.canonical && !p.noindex);
  const canonicals = new Set(indexable.map((p) => p.canonical));

  const robots = join(dist, 'robots.txt');
  if (!existsSync(robots)) out.push('robots.txt is missing from dist');
  else {
    const text = readFileSync(robots, 'utf8');
    for (const g of robotsGroups(text)) {
      for (const [key, value] of g.rules) {
        if (key === 'disallow' && value !== '') out.push(`robots.txt: «Disallow: ${value}» for ${g.agents.join(', ')} (the site closes nothing)`);
      }
    }
    const maps = [...text.matchAll(/^Sitemap:\s*(\S+)\s*$/gim)].map((m) => m[1]);
    if (maps.length !== 1 || maps[0] !== `${siteRoot}/sitemap.xml`) out.push(`robots.txt: Sitemap line is «${maps.join(' ')}», expected «${siteRoot}/sitemap.xml»`);
  }

  const smap = join(dist, 'sitemap.xml');
  if (!existsSync(smap)) out.push('sitemap.xml is missing from dist');
  else {
    const xml = readFileSync(smap, 'utf8');
    if (!/^<\?xml [^>]*\?>\s*<urlset [^>]*>[\s\S]*<\/urlset>\s*$/.test(xml)) out.push('sitemap.xml: not an <urlset> document');
    const urls = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
    const locs = urls.map((u) => /<loc>([^<]*)<\/loc>/.exec(u)?.[1] ?? '');
    if (new Set(locs).size !== locs.length) out.push('sitemap.xml: an address appears twice');
    for (const l of locs) if (!canonicals.has(l)) out.push(`sitemap.xml: ${l || '(empty loc)'} is not the canonical link of an indexable page`);
    for (const c of canonicals) if (!locs.includes(c)) out.push(`sitemap.xml: the indexable page ${c} is missing`);
    for (const p of pages.filter((q) => q.noindex)) if (locs.includes(p.canonical)) out.push(`sitemap.xml: lists a noindex page ${relative(dist, p.f)}`);
    for (const m of xml.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)) if (!/^\d{4}-\d{2}-\d{2}$/.test(m[1])) out.push(`sitemap.xml: lastmod «${m[1]}» is not a W3C date`);
    if (/<priority>|<changefreq>/.test(xml)) out.push('sitemap.xml: <priority> or <changefreq> (search engines ignore them)');
    for (const m of xml.matchAll(/<xhtml:link [^>]*href="([^"]*)"/g)) if (!canonicals.has(m[1])) out.push(`sitemap.xml: alternate ${m[1]} is not the canonical link of a page`);
  }

  const llms = join(dist, 'llms.txt');
  if (!existsSync(llms)) out.push('llms.txt is missing from dist');
  else {
    const text = readFileSync(llms, 'utf8');
    if (!/^# \S/.test(text)) out.push('llms.txt: the first line is not an H1');
    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const url = m[1];
      if (url === siteRoot || url.startsWith(`${siteRoot}/`)) {
        const r = resolveInternal(url, base, dist, origin);
        if (!r || r.problem || !existsSync(r.file) || !statSync(r.file).isFile()) out.push(`llms.txt: ${url} does not resolve to a file in dist`);
      } else if (!OUTSIDE.some((re) => re.test(url))) out.push(`llms.txt: ${url} is neither a page of the site nor the plugin's repository or card`);
    }
  }
  return { pages: pages.length, indexable: indexable.length, problems: out };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = rootOf(process.argv.slice(2));
  const dist = join(root, 'dist');
  if (!existsSync(dist)) { console.error(`FAIL no dist directory at ${dist}`); process.exit(1); }
  const base = (process.env.SITE_BASE || '/').replace(/\/?$/, '/');
  const origin = new URL(process.env.SITE_URL || 'https://ru-text.org').origin;
  const { pages, indexable, problems } = checkSeo(dist, base, origin);
  for (const p of problems) console.error(`FAIL ${p}`);
  console.log(`check-seo: ${pages} pages, ${indexable} indexable, ${problems.length} problems`);
  process.exit(problems.length ? 1 : 0);
}
