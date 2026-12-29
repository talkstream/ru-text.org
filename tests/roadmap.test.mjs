// The roadmap page: its two languages say the same, its numbers are fresh, and it says nothing it must not.
// The built pages are read again in e2e/roadmap.spec.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as data from '../src/data/roadmap.ts';
import { facts, factsProblems, fill, grouped, isOut, longDate, pairsOf, pieces, state, MAX_AGE_DAYS } from '../src/lib/roadmap.ts';
import { RULES, guard, privateRules } from '../src/lib/roadmap-guard.ts';
import { SEO } from '../src/lib/pages.ts';
import { nextFacts } from '../scripts/update-roadmap.mjs';

const DAY = 86_400_000;
const after = (iso, days) => new Date(Date.parse(`${iso}T12:00:00Z`) + days * DAY);
const pairs = pairsOf();

test('the numbers are fresh, and the text was written for the release line that is out', () => {
  assert.deepEqual(factsProblems(facts, new Date()), []);
});

test('red: old numbers, a date ahead, a new release line, a place counted twice', () => {
  const on = facts.numbersOn;
  assert.deepEqual(factsProblems(facts, after(on, MAX_AGE_DAYS)), []);
  assert.match(factsProblems(facts, after(on, MAX_AGE_DAYS + 1)).join(), /31 days old/);
  assert.deepEqual(factsProblems(facts, after(on, -1)), []);
  assert.match(factsProblems(facts, after(on, -3)).join(), /ahead of today/);
  assert.match(factsProblems({ ...facts, numbersOn: 'soon' }, new Date()).join(), /not a date/);
  assert.match(factsProblems({ ...facts, latestRelease: '3.2.0' }, after(on, 0)).join(), /read it again/);
  assert.deepEqual(factsProblems({ ...facts, latestRelease: `${data.WRITTEN_FOR}.7` }, after(on, 0)), []);
  assert.match(factsProblems({ ...facts, places: ['Codex', 'Codex'] }, after(on, 0)).join(), /twice/);
});

test('the marks follow the newest release', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => state(i, '2.12.0')), ['now', 'now', 'will', 'will', 'will']);
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => state(i, '2.10.10')), ['now', 'will', 'will', 'will', 'will']);
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => state(i, '3.0.1')), ['now', 'now', 'now', 'will', 'will']);
  assert.equal(isOut('2.12', '2.9.4'), false);
  assert.throws(() => isOut('2.12', 'v2.12'), /not a version/);
});

// What the two texts must share: numbers with their signs of a version, slots, links. «2 000» and “2,000” come from one fact, not from the texts.
const numbersIn = (s) => (s.replace(/\([^)]*\)/g, '').match(/\d+(?:\.\d+)*/g) ?? []).sort();
const slotsIn = (s) => (s.match(/\{\w+\}/g) ?? []).sort();
const linksIn = (s) => [...s.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
function drift(list) {
  const out = [];
  for (const { path, ru, en } of list) {
    if (!ru.trim() || !en.trim()) out.push(`${path}: one language is empty`);
    for (const [what, of] of [['numbers', numbersIn], ['slots', slotsIn], ['links', linksIn]]) {
      if (of(ru).join() !== of(en).join()) out.push(`${path}: ${what} differ: ${of(ru).join()} | ${of(en).join()}`);
    }
    if (/[А-Яа-яЁё«»\u00A0]/.test(en)) out.push(`${path}: Russian letters, quotes or a no-break space in the English text`);
  }
  return out;
}

test('the two languages agree in every pair: numbers, slots, links; the rows and states are one structure', () => {
  assert.deepEqual(drift(pairs), []);
  assert.equal(pairs.length, 138);
  const rows = data.PLACES.flatMap((g) => g.rows);
  assert.equal(rows.length, 13);
  for (const r of rows) for (const c of [r.now, r.later]) assert.ok(c === 'none' || c === 'same' || (c.ru && c.en));
});

test('red: a number, a link, a slot that differs, a text that is missing or left in Russian', () => {
  const one = (ru, en) => drift([{ path: 'x', ru, en }]).join();
  assert.match(one('с версии 3.1', 'from release 3.0'), /numbers differ/);
  assert.match(one('[тут](https://a.example)', '[here](https://b.example)'), /links differ/);
  assert.match(one('{cases} текстов', 'many texts'), /slots differ/);
  assert.match(one('текст', ''), /empty/);
  assert.match(one('«Алиса»', '«Alice»'), /Russian letters/);
});

test('every place of the «now» column has an instruction, and the other way round', () => {
  // The count of the page is of places where the skill is installed. «By the help of the service» is not an instruction of ours, and a place that has the
  // server alone is on /connect/: such rows are «now» and are not in the count.
  const ours = data.PLACES.flatMap((g) => g.rows).filter((r) => typeof r.now !== 'string' && !/help of the service|^the server by address/.test(r.now.en));
  const now = ours.flatMap((r) => r.name.en.replace(/, (?:a|coding) .*assistants?$/, '').replace(' and other chats', '').split(/, | and (?!app)/));
  assert.deepEqual([...now].sort(), [...facts.places].sort());
});

const slots = (locale) => ({ cases: facts.cases, date: longDate(facts.numbersOn, locale) });
const pageText = (locale) => [SEO.roadmap[locale].title, SEO.roadmap[locale].description, ...pairs.map((p) => fill(p[locale], slots(locale)))].join('\n');
const input = (locale, text = pageText(locale), rules = RULES) => ({ text, disclaimer: data.DISCLAIMER[locale], dates: [longDate(facts.numbersOn, locale)], rules });

const LOCAL = new URL('../.private-denylist.roadmap', import.meta.url);
for (const locale of ['ru', 'en']) {
  test(`the ${locale} text says nothing it must not`, (t) => {
    const local = existsSync(LOCAL) ? privateRules(readFileSync(LOCAL, 'utf8')) : [];
    t.diagnostic(local.length ? `${RULES.length} shapes, ${local.length} private entries` : `${RULES.length} shapes only: no .private-denylist.roadmap here`);
    assert.deepEqual(guard(input(locale, pageText(locale), [...RULES, ...local])), []);
  });

  test(`red: every rule catches its sample inside the ${locale} text; the sentence about names must stand once`, () => {
    const local = existsSync(LOCAL) ? privateRules(readFileSync(LOCAL, 'utf8')) : [];
    for (const r of [...RULES, ...local]) {
      assert.ok(guard(input(locale, `${pageText(locale)}\n${r.red}`, [r])).length > 0, `«${r.label}» does not catch its own sample`);
    }
    const text = pageText(locale);
    assert.match(guard(input(locale, text.replace(data.DISCLAIMER[locale], ''))).join(), /stands 0 times/);
    assert.match(guard(input(locale, `${text}\n${data.DISCLAIMER[locale]}`)).join(), /stands 2 times/);
  });
}

test('the private list: a broken line throws, a good one is a rule', () => {
  assert.throws(() => privateRules('word without a sample'), /entry 1/);
  const [r] = privateRules('# note\n\nzzz+\tzzzz');
  assert.equal(guard({ text: 'D. a zzzz b', disclaimer: 'D.', dates: [], rules: [r] }).length, 1);
});

test('dates, numbers, slots and the pieces of a line', () => {
  assert.equal(longDate('2026-12-24', 'ru'), '24\u00A0декабря\u00A02026\u00A0года');
  assert.equal(longDate('2026-12-04', 'en'), '4\u00A0December 2026');
  assert.throws(() => longDate('24.12.2026', 'en'), /not a date/);
  assert.equal(grouped(2000, 'ru'), '2\u00A0000');
  assert.equal(grouped(1234567, 'en'), '1,234,567');
  assert.equal(grouped(330, 'en'), '330');
  assert.throws(() => fill('{nothing}', {}), /no value/);
  assert.deepEqual(pieces('ru-text в ИИ-инструментах, [в репозитории](https://x.example/a) и [@b](https://y.example)'), [
    { text: 'ru-text', nw: true }, { text: ' в ' }, { text: 'ИИ-инструментах', nw: true }, { text: ', ' },
    { text: 'в репозитории', href: 'https://x.example/a' }, { text: ' и ' }, { text: '@b', href: 'https://y.example', nw: true },
  ]);
});

test('roadmap:facts: the new numbers and today\'s date; the hand-kept fields stay; a strange answer throws', () => {
  const good = { repo: { stargazers_count: 341 }, release: { tag_name: 'v3.0.0' }, readme: 'Более 2 000 лингвистических атомов: правил', dirs: [{ type: 'dir', name: '01-a' }, { type: 'dir', name: '02-b' }, { type: 'file', name: 'README.md' }] };
  const next = nextFacts(facts, good, '2027-01-20');
  assert.deepEqual(next, { ...facts, numbersOn: '2027-01-20', latestRelease: '3.0.0', stars: 341, cases: 2, rulesOver: 2000 });
  assert.throws(() => nextFacts(facts, { ...good, repo: { message: 'rate limit' } }, 'x'), /star count/);
  assert.throws(() => nextFacts(facts, { ...good, release: { tag_name: 'nightly' } }, 'x'), /version tag/);
  assert.throws(() => nextFacts(facts, { ...good, dirs: { message: 'Not Found' } }, 'x'), /test set/);
  assert.throws(() => nextFacts(facts, { ...good, readme: 'none' }, 'x'), /floor/);
});
