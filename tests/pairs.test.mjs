// Gate of the pairs «Было — стало» (src/lib/pairs.ts), which /rules/ shows. Every branch of the check has a red
// case here, and the prototype pairs of 08.12.2026 — «следит Петрова», «чтобы отделы работали
// быстрее» — are kept as red cases: they are the reason the check exists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { PAIRS } from '../src/data/pairs.ts';
import { checkPairs, checkPair, newWords } from '../src/lib/pairs.ts';

const PLUGIN = process.env.PLUGIN_DIR ?? './plugin-src';

// Frozen text of the reviewed pairs. A change of any pair changes this hash on purpose: the new text
// goes through proofreading and review again, and only then is the hash replaced.
// 25.12.2026, evening: two pairs are left, typography has a table; «Было» and «Стало» are word for word the same, the two rules are told in plainer words.
const FROZEN = '955d6626f2f4b46708abdb9423e38135fc132141f2ded2ad58d4e70ba55617f3';

const FILES = {
  'golden.md': 'Ответственными лицами осуществляется контроль за надлежащим исполнением поручений.',
  'rules.md': 'осуществлять контроль|контролировать\nв целях|чтобы, для',
};
const read = (f) => FILES[f];
const good = () => ({
  id: 'x',
  area: 'Канцелярит и информационный стиль',
  source: { file: 'golden.md', label: 'набор' },
  before: 'Ответственными лицами осуществляется контроль за надлежащим исполнением поручений.',
  marks: ['осуществляется контроль'],
  rule: 'правило',
  refs: [{ file: 'rules.md', quote: 'осуществлять контроль|контролировать' }],
  after: 'Ответственные лица контролируют надлежащее исполнение поручений.',
});
const has = (problems, re) => problems.some((p) => re.test(p));

test('the plugin checkout is present: the pairs are checked against it, never skipped', () => {
  assert.ok(existsSync(`${PLUGIN}/tools/golden`), `no plugin checkout at ${PLUGIN}`);
});

test('every pair passes the check', () => {
  assert.deepEqual(checkPairs(PAIRS, PLUGIN), []);
});

test('two pairs, each in one of the seven areas of the rules', () => {
  const areas = ['Типографика', 'Канцелярит и\u00a0информационный стиль', 'Пунктуация', 'Грамматика и стиль', 'UX-тексты', 'Деловая переписка', 'Признаки ИИ-текста'];
  assert.equal(PAIRS.length, 2);
  for (const p of PAIRS) assert.ok(areas.includes(p.area), `${p.id}: unknown area «${p.area}»`);
});

test('the pairs are frozen at their reviewed text', () => {
  const hash = createHash('sha256').update(JSON.stringify(PAIRS)).digest('hex');
  assert.equal(hash, FROZEN, 'a pair changed: proofread and review it again, then replace FROZEN');
});

test('green: a well-formed pair has no problem', () => {
  assert.deepEqual(checkPair(good(), read), []);
});

test('red: the prototype pair «следит Петрова» brings words that are not in «до» or the rule', () => {
  const p = { ...good(), after: 'следит Петрова' };
  const problems = checkPair(p, read);
  assert.ok(has(problems, /brings words absent.*следит, петрова/), problems.join('\n'));
});

test('red: the prototype pair «чтобы отделы работали быстрее» brings «отделы», «работали», «быстрее»', () => {
  const p = {
    ...good(),
    before: 'В целях повышения',
    source: { file: 'rules2.md', label: 'набор' },
    marks: ['В целях'],
    refs: [{ file: 'rules.md', quote: 'в целях|чтобы, для' }],
    after: 'чтобы отделы работали быстрее',
  };
  const problems = checkPair(p, (f) => (f === 'rules2.md' ? 'В целях повышения эффективности взаимодействия' : read(f)));
  assert.ok(has(problems, /brings words absent.*отделы, работали, быстрее/), problems.join('\n'));
});

test('red: «до» not found in its source', () => {
  assert.ok(has(checkPair({ ...good(), before: 'Контроль осуществляется ответственными лицами.' }, read), /not found verbatim/));
});

test('red: the source file is missing', () => {
  assert.ok(has(checkPair({ ...good(), source: { file: 'nope.md', label: 'x' } }, read), /source file «nope\.md» is missing/));
});

test('red: a marked span that is absent, or occurs twice', () => {
  assert.ok(has(checkPair({ ...good(), marks: ['контроль за контролем'] }, read), /occurs 0 times/));
  const twice = { ...good(), before: 'контроль и контроль', after: 'контроль', marks: ['контроль'] };
  assert.ok(has(checkPair(twice, (f) => (f === 'golden.md' ? 'контроль и контроль' : read(f))), /occurs 2 times/));
});

test('red: no marked span, no quoted corpus line', () => {
  assert.ok(has(checkPair({ ...good(), marks: [] }, read), /no marked span/));
  assert.ok(has(checkPair({ ...good(), refs: [] }, read), /no corpus line quoted/));
});

test('red: a corpus file that is missing, a quote that is not in it', () => {
  assert.ok(has(checkPair({ ...good(), refs: [{ file: 'gone.md', quote: 'x' }] }, read), /corpus file «gone\.md» is missing/));
  assert.ok(has(checkPair({ ...good(), refs: [{ file: 'rules.md', quote: 'осуществлять надзор|надзирать' }] }, read), /quote .* is not found/));
});

test('red: «после» equal to «до»', () => {
  const p = { ...good(), after: good().before };
  assert.ok(has(checkPair(p, read), /«после» equals «до»/));
});

test('red: two pairs with one id', () => {
  const problems = checkPairs([PAIRS[0], PAIRS[0]], PLUGIN);
  assert.ok(has(problems, /duplicate id/), problems.join('\n'));
});

test('words: inflection passes by a common prefix, a new stem does not', () => {
  assert.deepEqual(newWords('Ответственные лица контролируют', ['Ответственными лицами', 'контролировать']), []);
  assert.deepEqual(newWords('следит', ['следовать']), ['следит']);
  assert.deepEqual(newWords('Петрова', ['Ответственными лицами']), ['петрова']);
});

test('words: a word of three letters or fewer must match whole', () => {
  assert.deepEqual(newWords('на', ['в доме']), ['на']);
  assert.deepEqual(newWords('в', ['в доме']), []);
  assert.deepEqual(newWords('дом', ['дома']), ['дом']);
});

test('words: ё and е are one letter, case does not matter', () => {
  assert.deepEqual(newWords('Пришел', ['пришёл']), []);
});
