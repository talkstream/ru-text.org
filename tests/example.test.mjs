// The example paragraph of the home page (src/data/example.ts): its edits are the corpus's, its text is frozen,
// and every way the check can fail has a red case.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { EXAMPLE } from '../src/data/example.ts';
import { changesOf, exampleProblems, partsOf } from '../src/lib/example.ts';

const PLUGIN = process.env.PLUGIN_DIR ?? './plugin-src';
const read = (file) => { try { return readFileSync(`${PLUGIN}/${file}`, 'utf8'); } catch { return undefined; } };
// A change of the paragraph is a new review: read it again, check it against the skill, then replace the hash.
const FROZEN = '6e3bf54f7432d246bece6a68d079ea348ed88a0d9bcccbc913af0cee74d7d42d';

test('the paragraph passes against the plugin, and its text is the reviewed one', () => {
  assert.deepEqual(exampleProblems(EXAMPLE, read), []);
  // The address of a rule on the site is no part of the text.
  const text = JSON.stringify(EXAMPLE, (key, value) => (key === 'at' ? undefined : value));
  assert.equal(createHash('sha256').update(text).digest('hex'), FROZEN);
});

test('what the edits brought is marked in the second paragraph: every edit once, in order, and the rest is untouched', () => {
  const pieces = changesOf(EXAMPLE);
  assert.equal(pieces.map((p) => p.text).join(''), EXAMPLE.after);
  assert.deepEqual(pieces.filter((p) => p.changed).map((p) => p.text), EXAMPLE.spots.map((s) => s.to));
  assert.equal(pieces.at(-1).changed, false);
  assert.throws(() => changesOf({ ...EXAMPLE, after: EXAMPLE.after.replace('Доставляем', 'Возим') }), /«Доставляем» is not in «after»/);
});

test('the last sentence is live speech and stays as it was, in both paragraphs', () => {
  const last = 'Звоните: что горячее, то и посоветуем.';
  assert.ok(EXAMPLE.before.endsWith(last));
  assert.ok(EXAMPLE.after.replace(/\u00A0/g, ' ').endsWith(last));
  assert.equal(partsOf(EXAMPLE).at(-1).spot, undefined);
});

const files = { 'r.md': 'R1. Кавычки ёлочки\n## AD-6. Antithesis\nR15. Дефис' };
const small = (spot = {}, rest = {}) => ({ before: 'Он сказал "да" и ушёл.', after: 'Он сказал «да» и\u00A0ушёл.', spots: [{ mark: '"да"', to: '«да»', rule: 'R1', name: 'кавычки', why: 'так', ref: { file: 'r.md', quote: 'Кавычки ёлочки' }, ...spot }], ...rest });
const problems = (e) => exampleProblems(e, (f) => files[f]).join('\n');

test('green: a true edit, with and without a rule number', () => {
  assert.equal(problems(small()), '');
  assert.equal(problems(small({ rule: undefined })), '');
  assert.equal(problems(small({ rule: 'AD-6' })), '');
});

test('red: a mark that is absent, met twice or out of order; an edit nobody listed; a false quote, number or file', () => {
  assert.match(problems(small({ mark: 'нет' })), /must stand once/);
  assert.match(problems({ ...small(), before: 'Он сказал "да" и "да".' }), /must stand once/);
  const two = small();
  assert.match(problems({ ...two, spots: [two.spots[0], { ...two.spots[0], mark: 'Он', to: 'Он' }] }), /must stand once/);
  assert.match(problems(small({}, { after: 'Он сказал «да» и ушёл домой.' })), /not «before» with the listed edits/);
  assert.match(problems(small({ ref: { file: 'r.md', quote: 'лапки' } })), /is not in r\.md/);
  assert.match(problems(small({ rule: 'R5' })), /no rule R5/);
  assert.match(problems(small({ rule: 'R' })), /no rule R /);
  assert.match(problems(small({ ref: { file: 'x.md', quote: 'Кавычки' } })), /no file x\.md/);
});
