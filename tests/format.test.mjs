// Dates and the unbroken names (src/lib/format.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ruDate, nwParts } from '../src/lib/format.ts';

test('a date keeps its day with its month; the year may break only when asked', () => {
  assert.equal(ruDate('2026-12-08'), '8 декабря 2026');
  assert.equal(ruDate('2026-12-08', true), '8 декабря 2026');
  assert.throws(() => ruDate('2026-13-01'));
});

test('the names of the skills are the odd parts of the split, everything else stays as it was', () => {
  assert.deepEqual(nwParts('gemini extensions update ru-text'), ['gemini extensions update ', 'ru-text', '']);
  assert.deepEqual(nwParts('.cursor/skills/ru-text and ru-check'), ['.cursor/skills/', 'ru-text', ' and ', 'ru-check', '']);
  assert.deepEqual(nwParts('no name here'), ['no name here']);
  // An ordinal and a particle never leave a letter or two on the next line; a range of numbers and a longer word may break.
  assert.deepEqual(nwParts('«1-й и 2-го», как-то'), ['«', '1-й', ' и ', '2-го', '», ', 'как-то', '']);
  assert.deepEqual(nwParts('17-этажный, интернет-магазин'), ['17-этажный, интернет-магазин']);
  assert.deepEqual(nwParts('Tells of AI-written text, not an OpenAI-made one'), ['Tells of ', 'AI-written', ' text, not an OpenAI-made one']);
  assert.equal(nwParts('a ru-text b ru-score').join(''), 'a ru-text b ru-score');
});

test('a name inside a longer word is not split out', () => {
  assert.deepEqual(nwParts('the ru-textbook, xru-text'), ['the ru-textbook, xru-text']);
  assert.deepEqual(nwParts('dist/ru-text-skill.zip'), ['dist/', 'ru-text', '-skill.zip']);
});
