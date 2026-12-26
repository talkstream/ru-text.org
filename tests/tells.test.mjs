// The seventeen pairs of /ai-text/ against the plugin's files: every branch of the check has a red case.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { TELL_PAIRS } from '../src/data/tells.ts';
import { nameProblems, ruleText, tellProblems } from '../src/lib/tells.ts';
import { TELLS, addendaFiles, tellsOf } from '../src/lib/plugin-facts.ts';

const REF = `${process.env.PLUGIN_DIR ?? './plugin-src'}/skills/ru-text/references`;
const addenda = addendaFiles(readdirSync(REF)).map((f) => readFileSync(`${REF}/${f}`, 'utf8')).join('\n');
const change = (id, patch) => TELL_PAIRS.map((p) => (p.id === id ? { ...p, ...patch } : p));
const has = (pairs, re) => assert.ok(tellProblems(pairs, addenda).some((p) => re.test(p)), tellProblems(pairs, addenda).join('\n') || 'no problem found');

test('all seventeen tells have a pair and a carve-out, word for word from the corpus', () => {
  assert.equal(TELL_PAIRS.length, TELLS);
  assert.deepEqual(tellProblems(TELL_PAIRS, addenda), []);
});

test('red: a tell is missing, or out of order', () => {
  has(TELL_PAIRS.slice(1), /in order/);
  has([...TELL_PAIRS].reverse(), /in order/);
  has([], /found: none/);
});

test('red: a pair, a lawful example or a line of the rule that the corpus does not have', () => {
  has(change(9, { after: 'Скорость растёт.' }), /AD-9: the pair .* is not a row/);
  has(change(9, { example: 'Давайте разберёмся.' }), /AD-9: the lawful example .* is not in the rule/);
  has(change(2, { basis: ['parcellation is always wrong'] }), /AD-2: the rule does not say/);
});

test('the names are the ones the skill uses; red: another name, and a tell the skill has no name for', () => {
  const tells = tellsOf(addenda);
  assert.deepEqual(nameProblems(TELL_PAIRS, tells), []);
  assert.deepEqual(nameProblems(change(9, { called: 'пустое вступление' }), tells), ['AD-9: the skill calls it «пустой зачин», not «пустое вступление»']);
  assert.deepEqual(nameProblems(TELL_PAIRS, tells.filter((t) => t.id !== 12)), ['AD-12: the skill calls it «», not «выхолощенность»']);
});

test('red: a pair of one rule under the number of another', () => {
  const other = TELL_PAIRS.find((p) => p.id === 7);
  has(change(8, { before: other.before, after: other.after }), /AD-8: the pair/);
});

test('red: a carve-out with nothing behind it, a colon without an example', () => {
  has(change(2, { basis: [] }), /AD-2: the carve-out has neither/);
  has(change(9, { keep: 'Дальше идут шаги' }), /AD-9: a colon and an example/);
});

test('red: a rule that is not in the files', () => {
  assert.equal(ruleText(addenda, 99), '');
  assert.ok(tellProblems(TELL_PAIRS, addenda.replace('## AD-5. ', '## XX-5. ')).includes('AD-5: no such rule'));
});

test('a rule ends where the next one starts, and the last one at the end of the text', () => {
  const two = '## AD-1. One\n| a | b |\n## AD-2. Two\n| c | d |';
  assert.equal(ruleText(two, 1), '## AD-1. One | a | b |');
  assert.equal(ruleText(two, 2), '## AD-2. Two | c | d |');
});
