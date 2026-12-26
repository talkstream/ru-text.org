// The adjustment of the plugin Markdown for the inner pages (src/lib/inner-html.ts): the name of the skill never breaks on its hyphen,
// a table becomes a card table: a row has its name, and the cells that need their column heads carry them; a link follows the law of the site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { iconHtml } from '../src/lib/icons.ts';
import { adjustInnerHtml } from '../src/lib/inner-html.ts';
import { OUTSIDE_HTML } from '../src/lib/links.ts';

const NW = (s) => `<span class="nw">${s}</span>`;

test('the name is wrapped in text, a heading, inline code, a link and an address; a pre block is left alone', () => {
  assert.equal(adjustInnerHtml('<h2>Что такое ru-text</h2>'), `<h2>Что такое ${NW('ru-text')}</h2>`);
  assert.equal(adjustInnerHtml('<p>У ru-text нет сервера; ru-text, ru-text.</p>'), `<p>У ${NW('ru-text')} нет сервера; ${NW('ru-text')}, ${NW('ru-text')}.</p>`);
  assert.equal(adjustInnerHtml('<p><code>cd ru-text</code></p><pre><code>ru-text</code></pre>'), `<p><code>cd ${NW('ru-text')}</code></p><pre><code>ru-text</code></pre>`);
  assert.equal(adjustInnerHtml('<p><a href="mailto:a@ru-text.org">a@ru-text.org</a></p>'), `<p><a href="mailto:a@ru-text.org">a@${NW('ru-text')}.org</a></p>`);
  assert.equal(adjustInnerHtml('<p><a href="https://x">ru-text</a> ru-text-skill.zip</p>'), `<p><a${OUTSIDE_HTML} href="https://x">${NW('ru-text')}</a> ${NW('ru-text')}-skill.zip</p>`);
});

test('a name that is wrapped already is left as it is; text without the name is returned as it was', () => {
  const done = `<p>${NW('ru-text')} и ru-check</p>`;
  assert.equal(adjustInnerHtml(done), done);
  assert.equal(adjustInnerHtml('<p>Нет.</p>'), '<p>Нет.</p>');
});

test('a table: card classes, scope on the heads; the first cell names its row, and with two columns the second needs no label', () => {
  const html = adjustInnerHtml('<table><thead><tr><th>Что случилось</th><th>Куда писать</th></tr></thead><tbody><tr><td>Вопрос</td><td><a href="https://x">Обсуждения</a></td></tr></tbody></table>');
  assert.equal(html, `<table class="tbl tbl--stack tbl--phrases"><thead><tr><th scope="col">Что случилось</th><th scope="col">Куда писать</th></tr></thead><tbody><tr><th scope="row">Вопрос</th><td><a class="go nw"${OUTSIDE_HTML} href="https://x">Обсуждения${iconHtml('out')}</a></td></tr></tbody></table>`);
});

const table = (heads, rows) => `<table><thead><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

const cell = (html) => adjustInnerHtml(table(['А', 'Б'], [['Имя', html]])).split('<th scope="row">Имя</th>')[1].split('</tr>')[0];
test('a link that is all its cell says has ↗ and no line of its own; among other words, or beside another link, it is a part of the phrase: a line and no arrow', () => {
  assert.equal(cell('<a href="https://y">b</a>'), `<td><a class="go nw"${OUTSIDE_HTML} href="https://y">b${iconHtml('out')}</a></td>`);
  assert.equal(cell(' <a href="https://y"><code>b</code> c</a> '), `<td> <a class="go nw"${OUTSIDE_HTML} href="https://y"><code>b</code> c${iconHtml('out')}</a> </td>`);
  for (const phrase of ['<a href="https://y">b</a> и <a href="https://z">c</a>', '<a href="https://y">b</a> с текстом', 'Не там, по <a href="https://y">b</a>', '<a href="https://y">b</a><a href="https://z">c</a>']) {
    assert.ok(!cell(phrase).includes('<svg') && !cell(phrase).includes('class="go'), phrase);
    assert.equal(cell(phrase).split(OUTSIDE_HTML).length, phrase.split('<a ').length, phrase);
  }
  assert.ok(!adjustInnerHtml(table(['А', 'Б'], [['<a href="https://x">a</a>', 'б']])).includes('<svg'), 'the name of a row');
});

test('another site opens in a new tab wherever the link stands; an address of mail and a link inside the site do not, and have no arrow', () => {
  assert.equal(adjustInnerHtml('<p>По <a href="https://x/y">b</a>.</p>'), `<p>По <a${OUTSIDE_HTML} href="https://x/y">b</a>.</p>`);
  for (const near of ['mailto:a@b.ru', '/rules/', '#x']) {
    assert.equal(adjustInnerHtml(`<p><a href="${near}">b</a></p>`), `<p><a href="${near}">b</a></p>`);
    assert.equal(cell(`<a href="${near}">b</a>`), `<td><a href="${near}">b</a></td>`);
  }
});

test('with three columns the second and the third carry their heads; every row begins with its name; two tables do not share their heads', () => {
  const html = adjustInnerHtml(table(['А', 'Б', 'Куда "писать"'], [['1', '2', '3'], ['4', '5', '6']]) + table(['Г', 'Д', 'Е'], [['7', '8', '9']]));
  for (const x of ['<th scope="row">1</th><td data-label="Б">2</td><td data-label="Куда &quot;писать&quot;">3</td>', '<th scope="row">4</th><td data-label="Б">5</td>', '<th scope="row">7</th><td data-label="Д">8</td><td data-label="Е">9</td>']) assert.ok(html.includes(x), x);
});

test('a «>» inside an attribute and a comment are not text: the name inside them is left alone', () => {
  assert.equal(adjustInnerHtml('<p><a title="a > ru-text">x</a></p>'), '<p><a title="a > ru-text">x</a></p>');
  assert.equal(adjustInnerHtml('<!-- ru-text > here --><p>ru-text</p>'), `<!-- ru-text > here --><p>${NW('ru-text')}</p>`);
  // The «>» comes before the name: a tokenizer that ends a comment at the first «>» would wrap the name inside the comment.
  assert.equal(adjustInnerHtml('<!-- a > ru-text --><p>x</p>'), '<!-- a > ru-text --><p>x</p>');
});

test('a column head that is already HTML is not escaped twice in data-label', () => {
  assert.match(adjustInnerHtml(table(['a', 'Q &amp; A', 'b'], [['1', 'x', '2']])), /<td data-label="Q &amp; A">x<\/td>/);
});
