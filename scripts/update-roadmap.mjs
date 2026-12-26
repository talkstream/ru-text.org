// Refreshes the numbers of the roadmap that age (src/data/roadmap-facts.json) from the public repository of the plugin:
// the stars, the newest release (which turns the marks of the page), the texts of the test set on main, and the floor
// of the corpus that README.md states. The date of the numbers becomes today's. Written by hand and left alone here: `places`,
// the platforms with an instruction in INSTALL.md.
// Usage: npm run roadmap:facts          prints what changed; read the page after a new release line comes out. Both languages take the
// numbers from the same file: after the build `npm run en:read -- roadmap` writes down that the two pages are still in line (scripts/check-en.mjs).
import { readFileSync, writeFileSync } from 'node:fs';
import { REPO } from '../src/lib/jsonld.ts';

const FILE = new URL('../src/data/roadmap-facts.json', import.meta.url);

/** The next facts from what GitHub answered; anything that does not look like a number of its kind throws. */
export function nextFacts(prev, { repo, release, dirs, readme }, today) {
  const stars = repo?.stargazers_count;
  if (!Number.isInteger(stars) || stars < 0) throw new Error('no star count in the answer');
  const tag = /^v(\d+\.\d+\.\d+)$/.exec(release?.tag_name ?? '')?.[1];
  if (!tag) throw new Error(`the newest release has no version tag: ${release?.tag_name}`);
  const cases = Array.isArray(dirs) ? dirs.filter((d) => d.type === 'dir' && /^\d{2,}-/.test(d.name)).length : 0;
  if (cases === 0) throw new Error('no texts of the test set in the answer');
  const floor = /Более (\d[\d\u00A0 ]*\d)[\u00A0 ]лингвистических атомов/.exec(readme ?? '')?.[1];
  if (!floor) throw new Error('README.md no longer states the floor of the corpus');
  return { ...prev, numbersOn: today, latestRelease: tag, stars, cases, rulesOver: Number(floor.replace(/\D/g, '')) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const api = REPO.replace('https://github.com/', 'https://api.github.com/repos/');
  const get = async (url, kind = 'json') => {
    const r = await fetch(url, { headers: { 'User-Agent': 'roadmap-facts' }, signal: AbortSignal.timeout(20_000) });
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    return r[kind]();
  };
  const [repo, release, dirs, readme] = await Promise.all([
    get(api), get(`${api}/releases/latest`), get(`${api}/contents/tools/golden?ref=main`),
    get(`${REPO.replace('github.com', 'raw.githubusercontent.com')}/main/README.md`, 'text'),
  ]);
  const text = readFileSync(FILE, 'utf8');
  const prev = JSON.parse(text);
  const next = nextFacts(prev, { repo, release, dirs, readme }, new Date().toISOString().slice(0, 10));
  let out = text;
  for (const key of ['numbersOn', 'latestRelease', 'stars', 'cases', 'rulesOver']) {
    out = out.replace(new RegExp(`("${key}": )[^,\\n]+`), `$1${JSON.stringify(next[key])}`);
    console.log(`${key}: ${prev[key]}${prev[key] === next[key] ? '' : ` -> ${next[key]}`}`);
  }
  if (JSON.stringify(JSON.parse(out)) !== JSON.stringify(next)) throw new Error('the file was not rewritten as expected; nothing is saved');
  writeFileSync(FILE, out);
  if (out !== text) console.log('Then build the site, and: npm run en:read -- roadmap');
}
