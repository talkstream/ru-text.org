// What waits for approval never leaves in a release: the build of the real site stops, a build for showing goes on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { PENDING } from '../src/data/pending.ts';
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

// A page without its words could once be published by forgetting it (thirteen English stubs, 25.12.2026): there is no such part any more, and
// scripts/check-en.mjs asks for the English page of every Russian one.
test('no page is a stub in either language, and nothing of that kind waits', () => {
  for (const dir of ['src/pages', 'src/pages/en']) for (const f of readdirSync(dir).filter((n) => n.endsWith('.astro'))) assert.doesNotMatch(readFileSync(`${dir}/${f}`, 'utf8'), /<Stub|Not translated/, `${dir}/${f}`);
  assert.deepEqual(PENDING.filter((p) => ['drafts', 'english'].includes(p.id)), []);
});
