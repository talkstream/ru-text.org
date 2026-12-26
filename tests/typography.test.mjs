// The table «Не так — так» of /rules/ is the table of the plugin's SKILL.md: a rule the file gains, loses or renames stops the build.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NAMES, NUMBERS, rowId, typoRows } from '../src/data/typography.ts';

const skill = readFileSync(`${process.env.PLUGIN_DIR ?? './plugin-src'}/skills/ru-text/SKILL.md`, 'utf8');
const RANGE = '| En dash for ranges, no spaces | 10-15 дней | 10–15 дней |';

test('every rule of the file has its row, a Russian name and two different forms', () => {
  const rows = typoRows(skill);
  assert.equal(rows.length, Object.keys(NAMES).length);
  assert.deepEqual(rows[3], { name: NAMES['En dash for ranges, no spaces'], number: 'R21', wrong: '10-15 дней', right: '10–15 дней' });
  for (const r of rows) { assert.match(r.name, /[а-яё]/i); assert.notEqual(r.wrong, r.right, r.name); }
  // A space that breaks and one that does not look the same: that row is told in words.
  assert.match(rows.find((r) => r.name.startsWith('Неразрывный пробел')).wrong, /в\u00A0конце строки/);
  // Nor do three points and one sign.
  assert.deepEqual(rows.filter((r) => r.number === 'R45').map((r) => [r.wrong, r.right]), [['... три точки', '… один знак']]);
});

test('a reader looks a rule up by its number: the rows go up by it, and each has an address of its own', () => {
  const numbers = typoRows(skill).map((r) => r.number);
  assert.deepEqual(numbers, ['R1', 'R4', 'R13, R16', 'R21', 'R30', 'R37', 'R45', 'R53', 'R54', 'R55', 'R68', 'R73', 'R85']);
  assert.deepEqual([...new Set(numbers.map(rowId))].length, numbers.length);
  assert.deepEqual(['R13, R16', 'R1'].map(rowId), ['r13', 'r1']);
});

test('the number of every row is a rule of typography.md, and it speaks of the same thing', () => {
  const file = readFileSync(`${process.env.PLUGIN_DIR ?? './plugin-src'}/skills/ru-text/references/typography.md`, 'utf8');
  const says = { R1: /Основные кавычки/, R4: /Внутренние кавычки/, R13: /Длинное тире/, R16: /неразрывный/, R21: /диапазон/, R30: /После в, к, с/, R45: /U\+2026/, R53: /Разряды/, R54: /запятая/, R55: /падежное окончание/, R85: /№/, R73: /сокращений/, R68: /рубля/, R37: /Процент/ };
  assert.deepEqual(Object.keys(NUMBERS), Object.keys(NAMES));
  const numbers = Object.values(NUMBERS).flatMap((n) => n.split(', '));
  assert.deepEqual([...numbers].sort(), Object.keys(says).sort());
  for (const n of numbers) assert.match(new RegExp(`^${n}\\. .*$`, 'm').exec(file)?.[0] ?? 'no such rule', says[n], n);
});

test('red: a rule is gone, a new one came, one changed its name or its place, or the section is not there', () => {
  assert.ok(skill.includes(RANGE));
  assert.throws(() => typoRows(skill.replace(`${RANGE}\n`, '')), /- En dash for ranges, no spaces/);
  assert.throws(() => typoRows(skill.replace(RANGE, `${RANGE}\n| New rule | a | b |`)), /\+ New rule/);
  assert.throws(() => typoRows(skill.replace('| Numero sign |', '| Number sign |')), /\+ Number sign, - Numero sign/);
  const rows = skill.match(/^\| (?:Primary|Nested) quotes.*\n/gm);
  assert.throws(() => typoRows(skill.replace(rows.join(''), rows.reverse().join(''))), /the order differs/);
  assert.throws(() => typoRows('# no table'), /- Primary quotes/);
});
