// The English half of the data: every Russian text that a page takes from src/data has its English one in src/data/en, and numbers are the same numbers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { GROUPS } from '../src/data/ai-text.ts';
import { CHANGES } from '../src/data/changes-ru.ts';
import { COMPANY } from '../src/data/company.ts';
import { HEADINGS_EN, TELLS_EN } from '../src/data/en/ai-text.ts';
import { CHANGES_EN } from '../src/data/en/changes.ts';
import { COMPANY_EN } from '../src/data/en/company.ts';
import { AREAS_EN, LABELS_EN } from '../src/data/en/copy.ts';
import { EXAMPLE_EN } from '../src/data/en/example.ts';
import { CHECKS_EN } from '../src/data/en/install-checks.ts';
import { RULE_PAIRS_EN } from '../src/data/en/rule-pairs.ts';
import { RUSSIA_EN } from '../src/data/en/russia.ts';
import { SOURCES_EN } from '../src/data/en/sources.ts';
import { NAMES_EN, SEEN_EN } from '../src/data/en/typography.ts';
import { USERS_EN } from '../src/data/en/users.ts';
import { EXAMPLE } from '../src/data/example.ts';
import { CHECKS } from '../src/data/install-checks.ts';
import { RULE_PAIRS } from '../src/data/rule-pairs.ts';
import { LOCAL, PLATFORMS } from '../src/data/russia.ts';
import { SOURCES } from '../src/data/sources.ts';
import { TELL_PAIRS } from '../src/data/tells.ts';
import { NAMES } from '../src/data/typography.ts';
import { USERS } from '../src/data/users.ts';
import { AREAS } from '../src/lib/copy.ts';
import { enNumber, rub } from '../src/lib/format.ts';
import { PAGES } from '../src/lib/pages.ts';
import { markRussian, ruParts } from '../src/lib/ru-in-en.ts';

const same = (a, b, what) => assert.deepEqual([...a].sort(), [...b].sort(), what);

test('every page has an English file of its own, and none is a stub', () => {
  // Off the map of pages: the two papers of the service. The page of consent leads to them, and nothing on the site does.
  const closed = ['service'];
  same(readdirSync('src/pages/en'), ['index.astro', ...PAGES.map((p) => `${p.slug}.astro`), ...closed]);
  for (const f of closed) assert.ok(readdirSync('src/pages').includes(f), f);
  same(readdirSync('src/pages/en/service'), readdirSync('src/pages/service'));
  const files = readdirSync('src/pages/en', { recursive: true }).filter((f) => f.endsWith('.astro'));
  for (const f of files) assert.match(readFileSync(`src/pages/en/${f}`, 'utf8'), /locale="en"/, f);
});

test('nothing of the data is left without its English: releases, tells, pairs, rules, platforms, services, sources, projects', () => {
  same(Object.keys(CHANGES_EN), Object.keys(CHANGES), 'releases');
  same(Object.keys(TELLS_EN).map(Number), TELL_PAIRS.map((p) => p.id), 'tells');
  same(Object.keys(HEADINGS_EN), GROUPS.map((g) => g.id), 'groups of tells');
  same(Object.keys(RULE_PAIRS_EN), Object.keys(RULE_PAIRS), 'pairs of the rules');
  same(Object.keys(NAMES_EN), Object.keys(NAMES), 'rows of typography');
  same(Object.keys(AREAS_EN), AREAS.map((a) => a[0]), 'topics');
  same(Object.keys(LABELS_EN), Object.keys(CHECKS), 'platforms');
  same(Object.keys(USERS_EN), USERS.map((u) => u.name), 'projects');
  same(Object.keys(RUSSIA_EN), [...PLATFORMS, ...LOCAL].map((r) => r.pages[0].url), 'services');
  assert.equal(EXAMPLE_EN.spots.length, EXAMPLE.spots.length);
  assert.deepEqual(SOURCES_EN.map((g) => g.items.length), SOURCES.map((g) => g.items.length));
  assert.ok(Object.keys(SEEN_EN).every((k) => k in NAMES));
});

test('an English entry has the parts of the Russian one: the pages of a service, the note of a platform, the example of a carve-out', () => {
  for (const r of [...PLATFORMS, ...LOCAL]) assert.equal(RUSSIA_EN[r.pages[0].url].pages.length, r.pages.length, r.name);
  for (const [id, c] of Object.entries(CHECKS)) assert.deepEqual([Boolean(CHECKS_EN[id].note), Boolean(CHECKS_EN[id].named)], [Boolean(c.note), Boolean(c.named)], id);
  for (const p of TELL_PAIRS) {
    assert.equal(Boolean(TELLS_EN[p.id].example), Boolean(p.example), `AD-${p.id}`);
    assert.equal(TELLS_EN[p.id].keep.endsWith(':'), p.keep.endsWith(':'), `AD-${p.id}`);
  }
});

// A number that differs between the languages is a lost fact. Words are not compared: they are read by a person (scripts/check-en.mjs).
const numbers = (s) => (enNumber(s).replace(/(?<=\d),(?=\d{3}(?!\d))/g, '').match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(',', '.')).sort();
test('the numbers of an entry are the same in both languages', () => {
  for (const [v, c] of Object.entries(CHANGES)) assert.deepEqual(numbers(CHANGES_EN[v]).filter((n) => !['1', '2', '5'].includes(n)), numbers(c.text).filter((n) => !['1', '2', '5'].includes(n)), v);
  for (const r of [...PLATFORMS, ...LOCAL]) assert.deepEqual(numbers(RUSSIA_EN[r.pages[0].url].says), numbers(r.says), r.name);
  for (const [id, c] of Object.entries(CHECKS)) assert.deepEqual(numbers(CHECKS_EN[id].terms), numbers(c.terms), id);
  for (const u of USERS) assert.deepEqual(numbers(`${USERS_EN[u.name].what} ${USERS_EN[u.name].how}`), numbers(`${u.what} ${u.how}`), u.name);
  assert.deepEqual(numbers(COMPANY_EN.author), numbers(COMPANY.author.value));
  for (const p of TELL_PAIRS) for (const [ru, en] of [[p.after, TELLS_EN[p.id].after], [p.example ?? '', TELLS_EN[p.id].example ?? '']]) assert.deepEqual(numbers(en), numbers(ru), `AD-${p.id}: ${en}`);
});

test('a price for a reader abroad: the same number, the code of the currency; anything else throws', () => {
  assert.equal(rub(COMPANY.consult.value), 'RUB\u00A010,000');
  assert.equal(rub(COMPANY.licence.value), 'from RUB\u00A0120,000');
  for (const f of ['setup', 'training', 'pilot']) assert.match(rub(COMPANY[f].value), /^(from )?RUB\u00A0\d+,\d{3}$/);
  for (const bad of [null, '', '100 $', '10 000 ₽', 'около\u00A010\u202F000\u00A0₽']) assert.throws(() => rub(bad), /not a price in roubles/);
});

test('numbers in English: a comma between the groups, no other space touched', () => {
  assert.equal(enNumber('3\u202F200'), '3,200');
  assert.equal(enNumber('1 234 567 texts'), '1,234,567 texts');
  assert.equal(enNumber('версия 3.1 и 12 текстов'), 'версия 3.1 и 12 текстов');
  assert.equal(enNumber('270'), '270');
});

const marked = (s) => ruParts(s).map((p, i) => (i % 2 ? `[${p}]` : p)).join('');
test('Russian words inside an English line are found whole, and the marks of the English sentence stay outside', () => {
  assert.equal(marked('No Russian here.'), 'No Russian here.');
  assert.equal(marked('«Согласно», “under”, takes the dative: «приказу», not «приказа».'), '[«Согласно»], “under”, takes the dative: [«приказу»], not [«приказа»].');
  assert.equal(marked('“Clear” («Ясно, понятно») and more'), '“Clear” ([«Ясно, понятно»]) and more');
  assert.equal(marked('own ending: «1-й и\u00A02-й этажи», “floors”'), 'own ending: «1-[й и\u00A02-й этажи»], “floors”');
  assert.equal(marked('прогони ru-text, полная вычитка'), '[прогони ru-text, полная вычитка]');
  assert.equal(marked('a — б — c'), 'a — [б] — c');
  for (const s of ['x', '', 'слово', '«а» b «в»', 'Русский · English']) assert.equal(ruParts(s).join(''), s);
});

test('a file of the plugin keeps its words; only a Russian run gets its language, never inside a tag', () => {
  const html = '<p>Updated · <a href="x.ru.md" title="Русская">Русская версия</a></p>';
  assert.equal(markRussian(html), '<p>Updated · <a href="x.ru.md" title="Русская"><span lang="ru">Русская версия</span></a></p>');
  assert.equal(markRussian('<p>English only</p>'), '<p>English only</p>');
});
