// /ai-text/: every tell of the corpus stands there once, and nothing is said about models that the corpus does not record.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { GROUPS, MARKS, NO_MODELS, exampleOf, groupProblems } from '../src/data/ai-text.ts';
import { TELL_PAIRS } from '../src/data/tells.ts';
import { markedPieces } from '../src/lib/marks.ts';
import { addendaFiles } from '../src/lib/plugin-facts.ts';

const PLUGIN = process.env.PLUGIN_DIR ?? './plugin-src';
const read = (f) => readFileSync(`${PLUGIN}/${f}`, 'utf8');
const known = TELL_PAIRS.map((p) => p.id);
const without = (id) => GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => i.id !== id) }));

test('the four groups hold the seventeen tells, each once and described', () => {
  assert.deepEqual(groupProblems(GROUPS, known), []);
});

test('red: a tell is missing, stands twice, is not in the corpus, or has no description', () => {
  assert.deepEqual(groupProblems(without(6), known), ['AD-6 stands 0 times, not once']);
  assert.deepEqual(groupProblems([...GROUPS, { id: 'x', heading: 'x', items: [GROUPS[0].items[0]] }], known), ['AD-8 stands 2 times, not once']);
  assert.deepEqual(groupProblems(GROUPS, known.filter((id) => id !== 17)), ['AD-17 is not a tell of the corpus']);
  const bare = GROUPS.map((g) => ({ ...g, items: g.items.map((i) => (i.id === 1 ? { ...i, see: 'Тире.' } : i)) }));
  assert.deepEqual(groupProblems(bare, known), ['AD-1 has no plain description']);
});

test('the corpus still says that it keeps no breakdown by model', () => {
  assert.ok(read('skills/ru-text/references/addenda.md').replace(/\s+/g, ' ').includes(NO_MODELS));
});

test('the examples are the pairs; the first tell shows three dashes in a paragraph and what the rule makes of each', () => {
  const dir = 'skills/ru-text/references';
  const addenda = addendaFiles(readdirSync(`${PLUGIN}/${dir}`)).map((f) => read(`${dir}/${f}`)).join('\n');
  for (const p of TELL_PAIRS.filter((q) => q.id !== 1)) assert.deepEqual(exampleOf(p, addenda), { before: p.before, after: p.after });
  const first = exampleOf(TELL_PAIRS[0], addenda);
  assert.equal(first.before.split('—').length - 1, 3);
  assert.equal(first.after, 'Это важно. Он пришёл и\u00A0замолчал. Всё готово; можно начинать.');
  for (const row of [['Такого — нет', 'Такого нет'], ['Это — важно', 'Это очень важно']]) assert.throws(() => exampleOf(TELL_PAIRS[0], addenda, { 1: [row] }), /AD-1: «.+» is not a row/);
});

test('the wave stands under the tell and nothing else: words of «Было», gone from «Стало»', () => {
  const dir = 'skills/ru-text/references';
  const addenda = addendaFiles(readdirSync(`${PLUGIN}/${dir}`)).map((f) => read(`${dir}/${f}`)).join('\n');
  assert.deepEqual(Object.keys(MARKS).map(Number), known);
  const flat = (s) => s.replace(/\u00A0/g, ' ').toLowerCase();
  for (const p of TELL_PAIRS) {
    const { before, after } = exampleOf(p, addenda);
    const pieces = markedPieces(before, MARKS[p.id]);
    assert.equal(pieces.map((x) => x.text).join(''), before, `AD-${p.id}`);
    const marked = pieces.filter((x) => x.mark).map((x) => x.text);
    assert.equal(marked.length, p.id === 1 ? 3 : 1, `AD-${p.id}`);
    for (const m of marked) assert.ok(!flat(after).includes(flat(m)), `AD-${p.id}: «${m}» stays in «${after}»`);
  }
});

test('a text is cut at its marks in order; a mark that is not there, stands before the last one or is empty throws', () => {
  assert.deepEqual(markedPieces('а — б — в', ['—', '—']).filter((x) => x.mark).length, 2);
  assert.deepEqual(markedPieces('раз два', ['раз']), [{ text: 'раз', mark: true }, { text: ' два', mark: false }]);
  assert.deepEqual(markedPieces('раз', []), [{ text: 'раз', mark: false }]);
  for (const bad of [['три'], ['два', 'раз'], ['раз', 'раз'], ['']]) assert.throws(() => markedPieces('раз два', bad), /do not stand in/);
});
