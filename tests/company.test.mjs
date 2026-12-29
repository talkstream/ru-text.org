// The facts of /b2b/ (src/data/company.ts): what waits, what is approved, and what can be read from the plugin's files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COMPANY, FINDING, TRIED, NOT_TRIED, companyPending } from '../src/data/company.ts';
import { PENDING } from '../src/data/pending.ts';
import { facts } from '../src/lib/roadmap.ts';

const PLUGIN = process.env.PLUGIN_DIR ?? './plugin-src';
const read = (f) => readFileSync(`${PLUGIN}/${f}`, 'utf8').replace(/\s+/g, ' ');

test('an unapproved fact waits, an approved one does not; an approved fact without a value is an error', () => {
  const price = { what: 'цена', value: 'от 1 ₽' };
  assert.deepEqual(companyPending({ price: { ...price, approved: true } }), []);
  assert.deepEqual(companyPending({ price: { ...price, approved: false } }), [{ id: 'price', what: 'цена', waits: 'слово автора' }]);
  assert.equal(companyPending({ inn: { what: 'ИНН', value: null, approved: false } })[0].waits, 'значение от автора');
  assert.throws(() => companyPending({ inn: { what: 'ИНН', value: null, approved: true } }), /approved without a value/);
});

test('every waiting fact of the page is in the list the release build reads', () => {
  for (const p of companyPending()) assert.ok(PENDING.some((q) => q.id === p.id), p.id);
});

test('the line about the author stands in the words written on 25.12.2026; the measured set is the one of the repository', () => {
  assert.equal(COMPANY.author.approved, true);
  assert.match(COMPANY.author.value, /^Учу ИИ писать по-русски .* с\u00A02003\u00A0года, .* на\u00A0русском языке\.$/);
  assert.equal(TRIED.cases, facts.cases);
  assert.ok(TRIED.on <= NOT_TRIED.on);
});

test('the finding: the text and the rule it names are in the plugin, word for word', () => {
  assert.ok(read(FINDING.file).includes(FINDING.before));
  assert.ok(FINDING.before.includes(FINDING.after.replace(/\u00A0/g, ' '))); // the edit takes a phantom out and leaves the words of the author
  assert.ok(FINDING.why.startsWith(`${FINDING.ref.quote}: `) && FINDING.why.endsWith(`, ${FINDING.rule}`));
  assert.match(read(FINDING.ref.file), new RegExp(`## ${FINDING.rule}\\. [^#(]*\\(${FINDING.ref.quote}\\)`));
});

test('the registration numbers of the publisher are well formed: their check digits hold', () => {
  const inn = COMPANY.inn.value; const ogrnip = COMPANY.ogrnip.value;
  const sum = (w) => (w.reduce((s, k, i) => s + k * Number(inn[i]), 0) % 11) % 10;
  assert.match(inn, /^\d{12}$/);
  assert.equal(sum([7, 2, 4, 10, 3, 5, 9, 4, 6, 8]), Number(inn[10]));
  assert.equal(sum([3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8]), Number(inn[11]));
  assert.match(ogrnip, /^3\d{14}$/);
  assert.equal(Number(BigInt(ogrnip.slice(0, 14)) % 13n) % 10, Number(ogrnip[14]));
});
