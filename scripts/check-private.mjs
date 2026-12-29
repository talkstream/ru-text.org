// Gate: this repository is public. It must hold no private markers, neither in the tracked tree
// nor in the built dist/.
// The rules name SHAPES, never values: a deny-list that spells out what it protects publishes
// it. Literal values, if any, live in an untracked local file (.private-denylist at the root, one
// regular expression per line, listed in .gitignore); CI runs with the shapes only.
// This script and its test hold the shapes themselves and are excluded BY PATH, and nothing else is.
// Usage: node scripts/check-private.mjs [--root DIR]
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { walk } from './check-html.mjs';
import { rootOf } from './lib-safe.mjs';

export const PUBLIC_NAMES = ['org-site', 'org', 'notion-skill', 'skills', 'skill', 'own'];

export const PATTERNS = [
  ['sibling repository under this owner', /talkstream\/ru-text-/i],
  // ru-text-<word> is a sibling project unless it is a PUBLIC name of the plugin repository:
  // the release archives, the Notion template, this site's own package name and the key that keeps our own visits out of the counter.
  ['name of a sibling project (ru-text-<word>)', new RegExp(`ru-text-(?!(?:${PUBLIC_NAMES.join('|')})(?![a-z0-9-]))[a-z0-9]`, 'i')],
  // Three sub-domains are public, the counter of the site, the page where one connects the service and the service: go., auth. and mcp.ru-text.org, and
  // nothing before them; «2f» is the slash of an address inside an address (?connectorUrl=https%3A%2F%2F…).
  ['service sub-domain', /(?<![a-z0-9.-])(?!(?:2f)?(?:go|auth|mcp)\.ru-text\.org(?![a-z0-9-]))(?:[a-z0-9-]+\.)+ru-text\.org/i],
  ['any IP address literal', /(^|[^0-9.])([0-9]{1,3}\.){3}[0-9]{1,3}([^0-9.]|$)/],
  ['long all-digit domain label', /(^|[^0-9])[0-9]{8,}\.(xyz|com|ru|org|net|io|app|dev|top|site)\b/i],
  ['preview domain suffix', /\.xyz\b/i],
  ['payment provider', /yookassa|ЮKassa|ЮКасса/i],
  ['hosting provider', /selectel|селектел/i],
  ['admin token variable', /ADMIN_TOKEN/],
  ['deploy key material', /BEGIN (OPENSSH|RSA|EC) PRIVATE KEY/],
  ['home directory of a person', /\/(Users|home)\/[A-Za-z0-9._-]+\//],
  ['home-relative workspace path', /~\/(Projects\b|\.claude\/(runbooks|rules|hooks|projects)\b)/],
  ['scratch folder', /_scratch|scratchpad/i],
  ['system temporary path', /\/private\/(tmp|var)\//],
  // The papers of the closed repository: once a comment has named one of them, a step before the push.
  ['path of the closed repository', /\b(?:paneli|zamery|podachi|otchety)\/|private repository|\bapps\/[a-z-]+\/|\bADR-\d/i],
];

export const EXCLUDED = new Set(['scripts/check-private.mjs', 'tests/gates.test.mjs']);

export function localDenylist(root) {
  const file = join(root, '.private-denylist');
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#'))
    .map((l) => ['local deny-list entry', new RegExp(l, 'i')]);
}

export function scanText(text, patterns = PATTERNS) {
  const hits = [];
  text.split('\n').forEach((line, i) => {
    for (const [label, re] of patterns) if (re.test(line)) hits.push({ line: i + 1, label });
  });
  return hits;
}

/** The id of a heading is made of its words («What ru-text is» → what-ru-text-is), and they are read in the heading itself. */
export const withoutHeadingIds = (html) => html.replace(/(<h[1-6]\b[^>]*?)\sid="[^"]*"/g, '$1');

// package-lock.json: only the lines that name where a package comes from.
function lockLines(text) {
  return text.split('\n').map((l) => (/"(resolved|integrity)"/.test(l) ? l : '')).join('\n');
}

export function listFiles(root) {
  try {
    const out = execFileSync('git', ['-C', root, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return out.split('\0').filter(Boolean);
  } catch {
    return walk(root).map((f) => f.slice(root.length + 1)).filter((f) => !f.startsWith('node_modules/') && !f.startsWith('.git/'));
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = rootOf(process.argv.slice(2));
  const patterns = [...PATTERNS, ...localDenylist(root)];
  const files = listFiles(root);
  if (existsSync(join(root, 'dist'))) files.push(...walk(join(root, 'dist')).map((f) => f.slice(root.length + 1)));
  let bad = 0;
  let scanned = 0;
  for (const f of new Set(files)) {
    if (EXCLUDED.has(f) || f === '.private-denylist' || /\.(woff2|png|avif|ico)$/.test(f)) continue;
    const abs = join(root, f);
    if (!existsSync(abs) || !statSync(abs).isFile()) continue;
    scanned++;
    let text = readFileSync(abs, 'utf8');
    if (f === 'package-lock.json') text = lockLines(text);
    if (f.endsWith('.html')) text = withoutHeadingIds(text);
    for (const h of scanText(text, patterns)) { console.error(`FAIL ${f}:${h.line}: ${h.label}`); bad++; }
  }
  console.log(`check-private: ${scanned} files scanned, ${patterns.length} patterns (${patterns.length - PATTERNS.length} local), ${bad} hits`);
  process.exit(bad ? 1 : 0);
}
