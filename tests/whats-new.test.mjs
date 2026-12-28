// The page /new/ (src/data/whats-new.ts): every example is where its source says, every release has its day in CHANGELOG.md, the letter of the drawing is the
// recorded one, and a line has its two languages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ANSWER from '../src/data/answer.json' with { type: 'json' };
import { MARKS } from '../src/data/ai-text.ts';
import { MEANING } from '../src/data/measure.ts';
import { ADVICE, FIRST, LETTER, NEW, SERVED, SPOKEN, TELL, TELLS, UNSEEN, WAY, counted, wordsOf } from '../src/data/whats-new.ts';
import { COLUMNS, barsOf, linesOf } from '../src/lib/letter-bars.ts';
import { isOut, facts } from '../src/lib/roadmap.ts';
import { TELLS as ALL, versionsOf } from '../src/lib/plugin-facts.ts';

const PLUGIN = process.env.PLUGIN_DIR ?? './plugin-src';
const fold = (s) => s.replace(/[\s\u00a0\u202f]+/g, ' ');
const read = (file) => fold(readFileSync(join(PLUGIN, file), 'utf8'));

test('every example stands word for word in the file it names', () => {
  for (const [file, text] of [[SPOKEN.file, SPOKEN.colleague], [SPOKEN.file, SPOKEN.client], ...UNSEEN.places.map((p) => [SPOKEN.file, p]), [ADVICE.file, ADVICE.text], [ADVICE.ask.file, ADVICE.ask.quote]]) assert.ok(read(file).includes(fold(text)), `${file}: «${text}»`);
  assert.ok(ADVICE.text.startsWith(ADVICE.mark));
  assert.ok(SPOKEN.client.startsWith(SPOKEN.mark) && fold(SPOKEN.client).toLowerCase().endsWith(SPOKEN.after.toLowerCase()));
  assert.deepEqual([...fold(UNSEEN.text).matchAll(/«([^»]+)»/g)].map((m) => m[1]), UNSEEN.places);
  assert.ok(MARKS[TELL.id].every((m) => TELL.before.includes(m)));
});

test('the tells: nine before 2.0, eight with it, and the changelog of the plugin says which', () => {
  assert.deepEqual(TELLS, { before: 9, added: 8 });
  assert.equal(TELLS.before + TELLS.added, ALL);
  const log = read('CHANGELOG.md');
  const of = (v) => log.slice(log.indexOf(`## [${v}] - `)).split(' ## [')[0];
  for (let n = 10; n <= 17; n++) assert.ok(of('2.0.0').includes(`AD-${n}`), `AD-${n}`);
  assert.ok(of('1.10.0').includes('AD-9'));
});

test('the way: the releases are out, in their order, and each has its day; the page is about one of them', () => {
  const days = versionsOf(readFileSync(join(PLUGIN, 'CHANGELOG.md'), 'utf8'));
  let last = '';
  for (const w of WAY) {
    const day = days.find((v) => v.version === `${w.release}.0`)?.date;
    assert.ok(day && day > last, w.release);
    assert.ok(isOut(w.release, facts.latestRelease), w.release);
    last = day;
  }
  assert.deepEqual(WAY.filter((w) => w.now).map((w) => w.release), ['3.0']);
});

test('the letter is the recorded one: its edit, the reason of the edit, and the words that are counted', () => {
  assert.ok(ANSWER.with.includes(FIRST.why) && FIRST.before.startsWith(FIRST.mark));
  assert.ok(!LETTER.after.join(' ').includes('**'), 'the list of edits is no part of the letter');
  assert.equal(wordsOf(LETTER.before), ANSWER.text.split(/\s+/).length);
  assert.ok(wordsOf(LETTER.after) < wordsOf(LETTER.before));
  assert.deepEqual([1, 2, 5, 43, 28].map((n) => counted(n, false)), ['1\u00a0слово', '2\u00a0слова', '5\u00a0слов', '43\u00a0слова', '28\u00a0слов']);
  assert.equal(counted(43, true), '43\u00a0words');
});

test('a bar for a word: none is lost, none leaves the sheet, none lies on another; red is the mark alone', () => {
  const bars = barsOf(LETTER.before, FIRST.mark);
  assert.equal(bars.length, wordsOf(LETTER.before));
  assert.equal(bars.filter((b) => b.red).length, FIRST.mark.split(' ').length);
  bars.forEach((b, i) => {
    assert.ok(b.x + b.long <= COLUMNS, `bar ${i}`);
    const next = bars[i + 1];
    if (next?.line === b.line) assert.equal(next.x, b.x + b.long + 1);
  });
  assert.equal(linesOf(barsOf(['а б', 'в'])), 3); // an empty line parts two paragraphs
  assert.deepEqual(barsOf(['аааа бб'], undefined, 5).map((b) => b.line), [0, 1]); // a word that does not fit goes down
  assert.throws(() => barsOf(LETTER.before, 'Таких слов нет'), /no paragraph of the letter begins/);
});

test('the answer of the server keeps every word of the phrase and changes signs alone', () => {
  const words = (s) => s.replace(/(?<=\d)[\u202f ](?=\d{3})/g, '').match(/[\p{L}\d%]+/gu);
  assert.deepEqual(words(SERVED.after), words(SERVED.before));
  for (const m of SERVED.marks) assert.equal(SERVED.before.split(m).length, 2, m);
});

test('the count of lost meanings is the one of the changelog', () => {
  const { was, now, texts } = MEANING;
  assert.ok(read('CHANGELOG.md').includes(`On ${texts} texts it listed ${now.found} findings against ${was.found} for ${was.version}, and three model judges marked a lost meaning ${now.lost} times against ${was.lost}`));
  assert.equal(MEANING.judges, 3); // «три нейросети-судьи»
});

test('a line has both languages; the few that one language alone needs are glosses of the Russian examples', () => {
  const half = Object.entries(NEW).filter(([, l]) => !l.ru || !l.en).map(([k]) => k);
  assert.ok(half.every((k) => /Gloss$|^letterWhy$/.test(k)), half.join());
  for (const [k, l] of Object.entries(NEW)) if (l.ru) assert.deepEqual((l.en.match(/\{\w+\}/g) ?? []).sort(), (l.ru.match(/\{\w+\}/g) ?? []).sort(), k);
});
