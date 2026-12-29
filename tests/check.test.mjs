// What /check/ makes of the answer of the server, and what it says when there is none.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { CHECKS_A_DAY, MOST, SAMPLE, answerOf, passFor, ticketOf, wordsFor } from '../src/lib/check.ts';

const remark = (category, count = 1) => ({ category, message: 'm', count, places: [] });

test('an answer in the agreed form is taken, and any other is no answer', () => {
  const good = { corrected: 'а', findings: [remark('typography')], findingsTotal: 1 };
  assert.equal(answerOf(good), good);
  assert.ok(answerOf({ corrected: '', findings: [], findingsTotal: 0 }));
  for (const bad of [null, undefined, 'text', 7, [], {}, { ...good, corrected: 1 }, { ...good, findingsTotal: '1' }, { ...good, findings: {} },
    { ...good, findings: [null] }, { ...good, findings: [{ message: 'm', count: 1 }] }, { ...good, findings: [{ category: 'c', count: 1 }] }, { ...good, findings: [{ category: 'c', message: 'm' }] }])
    assert.equal(answerOf(bad), undefined, JSON.stringify(bad));
});

test('each refusal of the server has its own words, and an unknown one is «later»', () => {
  const words = Object.fromEntries(['empty', 'long', 'pass', 'often', 'limit', 'crowd', 'full', 'paused', 'later', 'offline'].map((w) => [w, `words of ${w}`]));
  for (const error of ['empty', 'long', 'pass', 'often', 'limit', 'crowd', 'full', 'paused']) assert.equal(wordsFor({ error }, words), `words of ${error}`);
  for (const body of [undefined, null, 'x', {}, { error: 'busy' }, { error: 'down' }, { error: 'failed' }, { error: 7 }]) assert.equal(wordsFor(body, words), 'words of later', JSON.stringify(body));
});

// The number itself is the server's: this holds the two pages to src/lib/check.ts.
test('both pages name the same limit', () => {
  for (const f of ['src/pages/check.astro', 'src/pages/en/check.astro']) assert.match(readFileSync(f, 'utf8').replaceAll('\\u00A0', ' '), new RegExp(`(?<!\\d)${CHECKS_A_DAY}(?!\\d)`), f);
});

test('the example fits the form and is wrong in the ways the page speaks of', () => {
  assert.ok(SAMPLE.length < MOST);
  for (const slip of [/ - /, /"/, /\d %/, /Данный/, /в целях/]) assert.match(SAMPLE, slip);
});

test('a ticket is taken in the agreed form, and one that asks for hours of work is not', () => {
  const good = { ticket: 'a.13.b.c', bits: 13 };
  assert.equal(ticketOf(good), good);
  for (const bad of [null, undefined, 'x', {}, { ticket: 'a' }, { bits: 13 }, { ticket: 7, bits: 13 }, { ticket: 'a', bits: '13' }, { ticket: 'a', bits: 25 }]) assert.equal(ticketOf(bad), undefined, JSON.stringify(bad));
});

test('a pass carries the ticket and the work, and is not given out before the server would take it', async () => {
  const began = performance.now();
  const pass = await passFor({ ticket: 'abc.10.nonce.signature', bits: 10 });
  assert.match(pass, /^abc\.10\.nonce\.signature\.\d+$/);
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pass));
  assert.ok(Math.clz32(new DataView(hash).getUint32(0)) >= 10);
  assert.ok(performance.now() - began >= 1_000, 'the pass is too young');
});
