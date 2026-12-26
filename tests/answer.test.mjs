// The two recorded answers of /how/ (src/data/answer.json): the letter is the one of the open set, and the answers are of the release the site tells of.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ANSWER from '../src/data/answer.json' with { type: 'json' };
import { RELEASE } from '../src/data/install-checks.ts';

test('the letter is the file of the open set, sign for sign, and both answers are whole', () => {
  const dir = process.env.PLUGIN_DIR ?? new URL('../plugin-src', import.meta.url).pathname;
  assert.equal(readFileSync(join(dir, ANSWER.file), 'utf8').trim(), ANSWER.text);
  for (const [id, first, last] of [['with', 'Уважаемый Иван!', 'на следующей неделе?»'], ['without', 'Текст грамотный:', 'назвать конкретные даты.']]) {
    assert.ok(ANSWER[id].startsWith(first), id);
    assert.ok(ANSWER[id].endsWith(last), id);
  }
});

test('whose the answers are is said by the data: the model, the day, the seconds, and the line of the release', () => {
  assert.match(ANSWER.model, /^Claude /);
  assert.match(ANSWER.on, /^\d{4}-\d{2}-\d{2}$/);
  for (const s of Object.values(ANSWER.seconds)) assert.ok(Number.isInteger(s) && s > 0);
  assert.equal(ANSWER.version.split('.').slice(0, 2).join('.'), RELEASE.split('.').slice(0, 2).join('.'));
});
