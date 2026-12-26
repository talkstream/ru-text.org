// The numbers about checking the skill (src/data/measure.ts): they agree with the open set of the plugin and with each other, and the number that
// is not there yet stops a release build.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { BENEFIT, COMPARED, FULL_RUN, MODEL, measurePending, runPending } from '../src/data/measure.ts';
import { TRIED } from '../src/data/company.ts';
import { PENDING } from '../src/data/pending.ts';
import { assertReleasable } from '../src/lib/pending.ts';

const PLUGIN = process.env.PLUGIN_DIR ?? './plugin-src';

test('the full run covers every text of the open set, and its parts add up', () => {
  assert.equal(readdirSync(`${PLUGIN}/tools/golden`).filter((d) => /^\d\d-/.test(d)).length, FULL_RUN.texts);
  assert.equal(FULL_RUN.keyed + FULL_RUN.clean + FULL_RUN.unlisted, FULL_RUN.texts);
  assert.ok(FULL_RUN.found <= FULL_RUN.places && FULL_RUN.keyedWhole < FULL_RUN.keyed);
  assert.ok(existsSync(`${PLUGIN}/${FULL_RUN.worst.file}/expected.md`));
  assert.match(readFileSync(`${PLUGIN}/${FULL_RUN.worst.file}/expected.md`, 'utf8'), /Обязаны найтись — пять находок/);
  assert.equal(FULL_RUN.worst.places, 5);
});

test('what the pages say of the full run holds: the parts of «Где он ошибается» make the 27 texts, and no clean text got a remark', () => {
  assert.equal(FULL_RUN.cleanRemarks, 0); // «ничего лишнего не отметил»
  assert.equal(FULL_RUN.worst.found, 0); // «пропустил все»
  const partly = FULL_RUN.keyed - FULL_RUN.keyedWhole - 1;
  assert.equal(partly, 6);
  assert.ok(FULL_RUN.places - FULL_RUN.found >= FULL_RUN.worst.places + partly); // each of them missed one at least
});

test('/b2b/ and /how/ speak of the same run', () => {
  assert.deepEqual({ ...TRIED }, { model: MODEL, version: FULL_RUN.version, cases: FULL_RUN.texts, on: FULL_RUN.on });
});

test('the comparison: nothing is fixed more often than it was planted', () => {
  for (const n of Object.values(COMPARED.fixed)) assert.ok(n <= COMPARED.places);
});

test('red: while there is no number for 3.0, a release build stops on it; with the number it goes on', () => {
  const site = new URL('https://ru-text.org');
  assert.deepEqual(measurePending(null).map((p) => p.id), ['benefit']);
  assert.throws(() => assertReleasable(measurePending(null), site, {}), /benefit: число пользы навыка 3\.0 \(ждёт: итоговый замер\)/);
  assert.deepEqual(measurePending({ version: '3.0.0', on: '2026-12-30', text: 'x' }), []);
  assert.equal(PENDING.some((p) => p.id === 'benefit'), BENEFIT === null);
});

test('30 of the open texts carry mistakes marked in advance: 27 with a list the program counts, 3 with the places told in words', () => {
  assert.equal(FULL_RUN.marked, FULL_RUN.keyed + FULL_RUN.unlisted);
  assert.equal(FULL_RUN.marked + FULL_RUN.clean, FULL_RUN.texts);
});

test('what the page says of the comparison holds: the two counts differ by less than one mistake in a hundred', () => {
  assert.ok(Math.abs(COMPARED.fixed.with - COMPARED.fixed.without) / COMPARED.places < 0.01);
});

test('red: when the site tells people to install a newer line than the one that was run, a release build stops; a patch of the same line does not', () => {
  const site = new URL('https://ru-text.org');
  const old = { version: '2.12.0' };
  assert.deepEqual(runPending('2.12.9', old, old), []);
  assert.throws(() => assertReleasable(runPending('3.0.0', old, old), site, {}), /full-run: прогон открытого набора: 2\.12\.0 при выпуске 3\.0\.0 \(ждёт: прогон этого выпуска\)/);
  // Each of the two holds the release by itself: a new run beside an old comparison is not enough.
  assert.deepEqual(runPending('3.0.0', { version: '3.0.0' }, old).map((p) => p.id), ['compared']);
  assert.deepEqual(runPending('3.0.0', old, { version: '3.0.0' }).map((p) => p.id), ['full-run']);
  assert.equal(PENDING.filter((p) => ['full-run', 'compared'].includes(p.id)).length, runPending().length);
});
