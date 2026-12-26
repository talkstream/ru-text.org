// What waits for approval never leaves in a release: the build of the real site stops, a build for showing goes on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { PENDING } from '../src/data/pending.ts';
import { PAGES, STUBS_EN } from '../src/lib/pages.ts';
import { assertReleasable } from '../src/lib/pending.ts';

const site = new URL('https://ru-text.org');
const one = [{ id: 'price', what: 'цена', waits: 'слово автора' }];

test('red: a release build with one waiting thing stops and names it', () => {
  assert.throws(() => assertReleasable(one, site, {}), /release build stopped, 1 not approved:\n {2}- price: цена \(ждёт: слово автора\)/);
  assert.throws(() => assertReleasable(one, site, { SITE_SHOW: '0' }), /not approved/);
  assert.throws(() => assertReleasable(one, site, { SITE_SHOW: '' }), /not approved/);
});

test('green: nothing waits; a build for showing; a preview by its flag or its address', () => {
  assert.doesNotThrow(() => assertReleasable([], site, {}));
  assert.doesNotThrow(() => assertReleasable(one, site, { SITE_SHOW: '1' }));
  assert.doesNotThrow(() => assertReleasable(one, site, { SITE_PREVIEW: '1' }));
  assert.doesNotThrow(() => assertReleasable(one, new URL('https://example.org'), {}));
});

test('every waiting thing has an id of its own, a name and what it waits for', () => {
  assert.equal(new Set(PENDING.map((p) => p.id)).size, PENDING.length);
  for (const p of PENDING) assert.ok(p.what && p.waits, p.id);
});

// The real command: `astro build` with the config of this repository. It stops before the first page, so dist/ is not touched.
test('the release build of this site stops while anything waits', { skip: PENDING.length === 0 && 'nothing waits' }, () => {
  const env = { ...process.env };
  for (const k of ['SITE_SHOW', 'SITE_PREVIEW', 'SITE_URL', 'SITE_BASE']) delete env[k];
  const r = spawnSync('npm', ['run', 'build'], { encoding: 'utf8', env });
  assert.notEqual(r.status, 0);
  for (const p of PENDING) assert.match(r.stdout + r.stderr, new RegExp(`- ${p.id}: `));
});

// The English pages that are not translated are generated from one list, and the same list stops a release: a stub cannot be published by
// forgetting it (the panel, 25.12.2026: thirteen empty pages, and nothing held them).
test('every English stub waits in the list, by the page it stands for; a translated page leaves it by itself', () => {
  const waits = PENDING.filter((p) => p.id === 'english');
  assert.equal(waits.length, STUBS_EN.length ? 1 : 0);
  if (STUBS_EN.length) assert.match(waits[0].what, new RegExp(`\\b${STUBS_EN.length}\\b`));
  assert.throws(() => assertReleasable(waits, site, {}), /- english: /);
  const files = readdirSync('src/pages/en').filter((f) => f.endsWith('.astro'));
  for (const f of files) {
    const stub = readFileSync(`src/pages/en/${f}`, 'utf8').includes('<Stub');
    const slug = f.replace('.astro', '');
    if (slug !== '[slug]') assert.equal(STUBS_EN.includes(slug), stub, f);
  }
  for (const p of PAGES) if (p.slug !== 'dashboard') assert.ok(STUBS_EN.includes(p.slug) || files.includes(`${p.slug}.astro`), p.slug);
});

test('no Russian page is a stub: 404 and the paused cabinet have their own words', () => {
  for (const f of readdirSync('src/pages').filter((n) => n.endsWith('.astro'))) assert.ok(!readFileSync(`src/pages/${f}`, 'utf8').includes('<Stub'), f);
  assert.deepEqual(PENDING.filter((p) => p.id === 'drafts'), []);
});
