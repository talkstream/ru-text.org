// The counter: an event is made of the words of the contract and of nothing else, and the privacy policy names every one of them.
// The contract, src/data/tally.json, is the file the server has; what is not in it, the server refuses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LEAVING, countOf, sourceOf } from '../src/lib/tally-client.ts';
import { TALLY, TALLY_ADDRESS, connectSrc, tallyAddress, tallyPage } from '../src/lib/tally.ts';
import { ADDRESSES } from '../src/lib/install-facts.ts';
import { PAGES } from '../src/lib/pages.ts';
import { CHATGPT_CARD, CLAUDE_PLUGINS, REPO } from '../src/lib/site.ts';

/** An event of the page is one the server takes: its name, exactly its fields, each a word of its list. */
const taken = ([event, fields = {}]) => {
  assert.ok(event in TALLY.events, event);
  assert.deepEqual(Object.keys(fields).sort(), [...TALLY.events[event]].sort(), event);
  for (const [field, word] of Object.entries(fields)) assert.ok(TALLY[field].includes(word), `${event}: ${field} ${word}`);
};

test('the contract is whole: every field of an event has its list of words, and no list is left without an event', () => {
  const lists = Object.keys(TALLY).filter((k) => !['events', 'page', 'language'].includes(k));
  assert.deepEqual([...new Set(Object.values(TALLY.events).flat())].sort(), lists.sort());
  assert.deepEqual(TALLY.language, ['ru', 'en']);
});

test('where a visitor has come from: the word of a site, whatever its country and sub-domain; an unknown one is other, an empty tab direct', () => {
  for (const [from, word] of [
    ['', 'direct'],
    ['https://www.google.com/', 'google'], ['https://www.google.co.uk/', 'google'], ['https://google.ru/search?q=x', 'google'], ['android-app://com.google.android.googlequicksearchbox/', 'google'],
    ['https://yandex.ru/', 'yandex'], ['https://ya.ru/', 'yandex'], ['https://alice.yandex.ru/', 'yandex'], ['https://yandex.com.tr/', 'yandex'],
    ['https://www.bing.com/', 'bing'], ['https://github.com/', 'github'], ['https://docs.github.com/en', 'github'],
    ['https://chatgpt.com/', 'chatgpt'], ['https://chat.openai.com/', 'chatgpt'], ['https://claude.ai/', 'claude'], ['https://claude.com/plugins', 'claude'],
    ['https://t.me/', 'telegram'], ['https://web.telegram.org/', 'telegram'], ['android-app://org.telegram.messenger/', 'telegram'], ['https://habr.com/ru/', 'habr'], ['https://m.habr.com/', 'habr'],
    ['https://duckduckgo.com/', 'other'], ['https://example.com/google.com/', 'other'], ['https://notgoogle.com/', 'other'], ['https://rya.ru/', 'other'], ['https://xt.me/', 'other'], ['http://localhost:4329/', 'other'], ['http://constructor/', 'other'],
  ]) {
    assert.equal(sourceOf(from), word, from);
    assert.ok(TALLY.source.includes(word), word);
  }
});

test('a press is counted by the words of the contract, one press as one event; a press on anything else is not counted', () => {
  for (const way of TALLY.way) {
    for (const at of [{ tile: way }, { answer: 'yes' }, { answer: 'no' }, { fails: 'no-card' }, ...LEAVING.map(([start]) => ({ href: `${start}x` }))]) taken(countOf(at, way));
    assert.deepEqual(countOf({ tile: way }, 'none'), ['choose', { way }]);
    assert.deepEqual(countOf({ answer: 'yes' }, way), ['works', { way }]);
    assert.deepEqual(countOf({ answer: 'no' }, way), ['fails', { way, reason: 'mismatch' }]);
    assert.deepEqual(countOf({ fails: 'no-card' }, way), ['fails', { way, reason: 'no-card' }]);
    taken(['copy', { way }]);
  }
  for (const source of TALLY.source) taken(['visit', { source }]);
  for (const at of [{}, { href: '' }, { href: `${REPO}/releases` }, { href: `${REPO}/releases.atom` }, { href: 'https://help.openai.com/' }, { href: 'https://claude.ai/' }, { href: 'https://ru-text.org/install/' }, { fails: undefined }]) assert.equal(countOf(at, 'chatgpt'), undefined, JSON.stringify(at));
});

test('the links the site has: the card, the page of plugins, the page of a release, the mail and Telegram', () => {
  assert.deepEqual(countOf({ href: CHATGPT_CARD }, 'none'), ['card', { way: 'chatgpt' }]);
  assert.deepEqual(countOf({ href: CLAUDE_PLUGINS }, 'none'), ['card', { way: 'claude' }]);
  assert.deepEqual(countOf({ href: ADDRESSES.releaseLatest }, 'none'), ['release', undefined]);
  assert.deepEqual(countOf({ href: 'mailto:support@ru-text.org' }, 'none'), ['contact', { how: 'mail' }]);
  assert.deepEqual(countOf({ href: 'https://t.me/nafigator' }, 'none'), ['contact', { how: 'telegram' }]);
});

test('only a release speaks to the counter: a build for showing, a preview and another address have none', () => {
  const site = new URL('https://ru-text.org');
  assert.equal(tallyAddress(site, {}), TALLY_ADDRESS);
  for (const [s, env] of [[site, { SITE_SHOW: '1' }], [site, { SITE_PREVIEW: '1' }], [new URL('https://talkstream.github.io'), {}], [new URL('http://localhost:4321'), {}], [undefined, {}]]) assert.equal(tallyAddress(s, env), undefined);
  assert.equal(connectSrc(TALLY_ADDRESS), 'connect-src https://go.ru-text.org/n');
  assert.equal(connectSrc(), "connect-src 'none'");
});

test('every page has its word in the contract; the paused cabinet has none and is not counted', () => {
  assert.deepEqual([tallyPage('', true), tallyPage('', false), tallyPage('ai-text/', true)], ['home', '404', 'ai-text']);
  assert.deepEqual(PAGES.filter((p) => tallyPage(`${p.slug}/`, true) === undefined).map((p) => p.slug), ['dashboard']);
  assert.deepEqual([...TALLY.page].sort(), ['home', '404', ...PAGES.map((p) => p.slug).filter((s) => s !== 'dashboard')].sort());
});

// What is counted is told in full: every word of the contract has its words in the section of the policy about the site, in both languages. A new word
// in tally.json has no row here, and the test is red until both papers name it.
const SAID = {
  visit: ['заход на сайт', 'a visit to the site'], choose: ['«Где вы пишете?»', '“Where do you write?”'], copy: ['копирование кнопкой', 'copying with a button'],
  card: ['в карточку ru-text в ChatGPT или на страницу плагинов Claude', 'to the ru-text card in ChatGPT or to the plugins page in Claude'], release: ['на страницу выпуска', 'to the page of a ru-text release'],
  contact: ['на адрес почты или на Telegram', 'on an email address or on Telegram'], works: ['ответ «Да»', 'the answer “Yes”'], fails: ['ответ «Нет»', 'the answer “No”'],
  source: { direct: ['напрямую', 'directly'], google: ['Google'], yandex: ['Яндекса', 'Yandex'], bing: ['Bing'], github: ['GitHub'], chatgpt: ['ChatGPT'], claude: ['Claude'], telegram: ['Telegram'], habr: ['Хабра', 'Habr'], other: ['с другого сайта', 'from another site'] },
  way: { chatgpt: ['ChatGPT'], claude: ['Claude'], chat: ['чат («Алиса», ГигаЧат, DeepSeek)', 'a chat (Alice, GigaChat, DeepSeek)'], agent: ['агент (Claude Code, Codex, Cursor)', 'an agent (Claude Code, Codex, Cursor)'], other: ['другая программа', 'another program'], none: ['в другой части страницы', 'in another part of the page'] },
  how: { mail: ['на адрес почты', 'on an email address'], telegram: ['Telegram'] },
  reason: { 'no-card': ['карточка не открылась', 'the card did not open'], 'no-menu': ['нет нужного пункта в меню', 'the menu has no such item'], 'old-program': ['программа старая', 'the program is old'], mismatch: ['ответ не сошёлся', 'the answer does not match'], other: ['другая причина', 'another reason'] },
  page: ['страница', 'the page'], language: ['язык', 'the language'],
};
for (const [i, file, heading] of [[0, 'PRIVACY_POLICY.ru.md', '## Сайт'], [1, 'PRIVACY_POLICY.md', '## The website']]) {
  test(`the privacy policy names every event of the counter, every word it sends and whoever receives it: ${file}`, () => {
    const paper = readFileSync(join(process.env.PLUGIN_DIR ?? new URL('../plugin-src', import.meta.url).pathname, file), 'utf8').replace(/[\s\u00A0]+/g, ' ');
    const section = paper.slice(paper.indexOf(`${heading} `)).slice(3).split(' ## ')[0].replace(/\*\*/g, '').toLowerCase();
    const silent = [];
    const says = (what, words) => { if (!words) silent.push(`${what}: no words for it in this test`); else if (!section.includes((words[i] ?? words[0]).toLowerCase())) silent.push(`${what}: «${words[i] ?? words[0]}»`); };
    for (const event of Object.keys(TALLY.events)) says(event, SAID[event]);
    for (const field of ['source', 'way', 'how', 'reason']) for (const word of TALLY[field]) says(`${field} ${word}`, SAID[field][word]);
    for (const field of ['page', 'language']) says(field, SAID[field]);
    for (const receiver of [new URL(TALLY_ADDRESS).host, 'Cloudflare']) says('receiver', [receiver]);
    assert.deepEqual(silent, [], `${file}, section «${heading.slice(3)}», is silent about ${silent.length} things the site counts`);
  });
}
