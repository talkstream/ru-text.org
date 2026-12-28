// What the drawings of /rules/, /changelog/ and /b2b/ are counted from: the parts of the reference, the releases by month, the days of the setup.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { AREA_FILES, addendaFiles, areaShares, versionsOf } from '../src/lib/plugin-facts.ts';
import { monthsOf } from '../src/lib/release-months.ts';
import { AREAS } from '../src/lib/copy.ts';

const PLUGIN = process.env.PLUGIN_DIR ?? './plugin-src';

test('the areas of /rules/ share the whole reference: no file of rules is left out, none is counted twice, the parts make one', () => {
  assert.deepEqual(Object.keys(AREA_FILES), AREAS.map((a) => a[0]));
  const all = readdirSync(join(PLUGIN, 'skills/ru-text/references')).filter((f) => f.endsWith('.md'));
  const counted = Object.values(AREA_FILES).flatMap((f) => (f === 'addenda' ? addendaFiles(all) : f));
  // The scale of the score and the list of sources hold no rules of an area.
  assert.deepEqual([...counted, 'scoring.md', 'sources.md'].sort(), all.sort());
  const shares = Object.values(areaShares(PLUGIN));
  assert.ok(Math.abs(shares.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.ok(shares.every((s) => s > 0.03), String(shares));
});

test('the months: every release in its month, an empty month in its place, the oldest at the ground; a year turns', () => {
  const months = monthsOf([{ date: '2027-01-02', edits: true }, { date: '2026-11-30', edits: false }, { date: '2026-11-01', edits: true }]);
  assert.deepEqual(months, [{ id: '2026-11', releases: [true, false] }, { id: '2026-12', releases: [] }, { id: '2027-01', releases: [true] }]);
  assert.throws(() => monthsOf([]), /no releases/);
  assert.throws(() => monthsOf([{ date: '2026-01-01', edits: true }, { date: '2026-02-01', edits: true }]), /order/);
  const versions = versionsOf(readFileSync(join(PLUGIN, 'CHANGELOG.md'), 'utf8'));
  const real = monthsOf(versions.map((v) => ({ date: v.date, edits: true })));
  assert.equal(real.reduce((n, m) => n + m.releases.length, 0), versions.length);
});
