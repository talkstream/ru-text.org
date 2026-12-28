// /law/ says what a law says, so every line of it stands on the words of a source, and the two languages stand on the same ones.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DICTIONARY_OF, DUTY, FACTS, FINES, fineText, LAW_APPROVED, LOANS, READ_ON } from '../src/data/law.ts';
import { PAGES } from '../src/lib/pages.ts';

const page = (path) => readFileSync(path, 'utf8');
const RU = page('src/pages/law.astro');
const EN = page('src/pages/en/law.astro');

test('every fact has an official or a law page, the words of it, and a day that exists', () => {
  for (const [name, { url, quote }] of Object.entries(FACTS)) {
    assert.match(new URL(url).hostname, /^(www\.)?(consultant|garant|legalacts|rulaws|ruslang)\.ru$|^zpp\.rospotrebnadzor\.ru$|^tyumen\.fas\.gov\.ru$/, name);
    assert.ok(quote.length > 40 && !/\u00a0/.test(quote), name);
  }
  for (const day of [READ_ON, DICTIONARY_OF]) assert.equal(new Date(day).toISOString().slice(0, 10), day);
});

test('both pages lead to the same sources, and to one for every claim', () => {
  const used = (text) => [...new Set([...text.matchAll(/FACTS\.(\w+)\.url/g)].map((m) => m[1]))].sort();
  assert.deepEqual(used(EN), used(RU));
  const linked = new Set(used(RU).map((k) => FACTS[k].url));
  // Four rest on a page that needs no link of its own: who answers as an official, from what day, the first warning, the court fee.
  for (const [name, { url }] of Object.entries(FACTS)) if (!['trader', 'since', 'warning', 'duty'].includes(name)) assert.ok(linked.has(url), name);
});

test('the sums of the fines are those of the code, both pages draw them and lead from the first screen to them', () => {
  assert.match(FACTS.fineConsumer.quote, /от пятисот до одной тысячи .* от пяти тысяч до десяти тысяч/);
  assert.match(FACTS.fineAds.quote, /от четырех тысяч до двадцати тысяч .* от ста тысяч до пятисот тысяч/);
  const [signs, ads] = [[5000, 10_000], [100_000, 500_000]];
  const half = (sum) => sum.map((n) => n / 2); // article 4.1.2: half of the least, half of the most
  assert.match(FACTS.small.quote, /от половины минимального размера .* до половины максимального размера/);
  assert.deepEqual(FINES, { signs: { trader: [500, 1000], small: half(signs), company: signs }, ads: { trader: [4000, 20_000], small: half(ads), company: ads } });
  assert.match(FACTS.duty.quote, /для физических лиц - 3 000 .* для организаций - 20 000/);
  assert.deepEqual(DUTY, { trader: 3000, company: 20_000 });
  assert.equal(fineText(FINES.ads.company, 'ru'), '100\u00a0000–500\u00a0000\u00a0₽');
  assert.equal(fineText(FINES.signs.trader, 'en'), '₽500–1,000');
  for (const [text, locale] of [[RU, 'ru'], [EN, 'en']]) {
    assert.ok(text.includes(`<PicFines locale="${locale}"`), locale);
    for (const where of ['signs', 'ads']) for (const who of ['trader', 'small', 'company']) assert.ok(text.includes(`{fineText([FINES.${where}.${who}[1]], '${locale}')}`), `${locale} ${where} ${who}`);
    assert.ok(text.includes('href="#h-fines"') && text.includes('id="h-fines"'), locale);
    // A sum written by hand would not follow the data.
    assert.doesNotMatch(text.replace(/&nbsp;|\u00a0/g, ' '), /\d[ ,]000 ?₽|₽\d/, locale);
  }
});

test('the nine words: two are in the dictionary, and each of the others has a word instead', () => {
  assert.equal(LOANS.length, 9);
  assert.deepEqual(LOANS.filter((l) => l.listed).map((l) => l.word), ['блог', 'нетворкинг']);
  for (const l of LOANS) {
    assert.equal(l.instead === undefined, l.listed, l.word);
    assert.ok(EN.includes(`  ${l.word}: ['`), l.word);
  }
});

test('the index follows the word of the author', () => {
  for (const text of [RU, EN]) assert.match(text, /indexable=\{LAW_APPROVED\}/);
  assert.equal(LAW_APPROVED, PAGES.some((p) => p.slug === 'law'));
});
