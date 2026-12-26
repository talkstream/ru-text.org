// The Markdown cutter and the link rewriter of src/lib/plugin-md.ts, on small files and on the real plugin files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { pieces, rewriteLinks, prefixIds, pieceId } from '../src/lib/plugin-md.ts';

const doc = '# Title\n\nIntro.\n\n## One\n\nA.\n\n### One-a\n\nB.\n\n## Two\n\n```\n## not a heading\n```\n\nC.\n';

test('pieces: the whole file without its h1, then each section; a fence hides its lines', () => {
  const p = pieces('X.md', doc);
  assert.deepEqual(p.map((x) => [x.kind, x.id]), [['file', 'X.md'], ['h3', 'X.md::One::One-a'], ['h2', 'X.md::One'], ['h2', 'X.md::Two']]);
  assert.equal(p[0].heading, 'Title');
  assert.doesNotMatch(p[0].body, /^# Title/m);
  assert.match(p[0].body, /## not a heading/);
  assert.equal(p.find((x) => x.id === 'X.md::One').body, 'A.\n\n### One-a\n\nB.');
  assert.equal(p.find((x) => x.id === 'X.md::One::One-a').body, 'B.');
  assert.match(p.find((x) => x.id === 'X.md::Two').body, /^```/);
});

test('pieceId joins the path with two colons', () => {
  assert.equal(pieceId('A.md', 'B', 'C'), 'A.md::B::C');
});

test('rewriteLinks: a relative link goes to GitHub at the ref, a heading link loses its link, an image is dropped, an absolute link stays', () => {
  const md = '[a](docs/x.md) [b](#head) ![i](p.png) [c](https://e.org/x) [d](../up.md#f) [e](mailto:a@b.c)';
  const out = rewriteLinks(md, 'sub/F.md', 'v1');
  assert.equal(out, '[a](https://github.com/talkstream/ru-text/blob/v1/sub/docs/x.md) b  [c](https://e.org/x) [d](https://github.com/talkstream/ru-text/blob/v1/up.md#f) [e](mailto:a@b.c)');
  assert.equal(rewriteLinks('[a](docs/x.md)', 'F.md', 'main'), '[a](https://github.com/talkstream/ru-text/blob/main/docs/x.md)');
  // A file the site shows itself is a page of the site; its neighbour with a longer name is not.
  const own = { 'P.md': '/en/privacy/', 'sub/P.md': '/x/' };
  assert.equal(rewriteLinks('[a](P.md) [b](P.md#c) [d](P.ru.md)', 'F.md', 'main', own), '[a](/en/privacy/) [b](/en/privacy/#c) [d](https://github.com/talkstream/ru-text/blob/main/P.ru.md)');
  assert.equal(rewriteLinks('[a](P.md) [b](../P.md)', 'sub/F.md', 'main', own), '[a](/x/) [b](/en/privacy/)');
});

test('prefixIds keeps the ids of two rendered pieces apart', () => {
  assert.equal(prefixIds('<h2 id="a">x</h2><h3 class="k" id="b">y</h3>', 'p'), '<h2 id="p-a">x</h2><h3 class="k" id="p-b">y</h3>');
});

const plugin = new URL('../plugin-src/', import.meta.url);
test('real files: the Russian block of SECURITY.md and of SUPPORT.md are pieces, and no piece of a plugin file is empty', { skip: !existsSync(new URL('SECURITY.md', plugin)) }, () => {
  for (const f of ['SECURITY.md', 'SUPPORT.md', 'PRIVACY_POLICY.ru.md', 'TERMS.ru.md', 'PRIVACY_POLICY.md', 'TERMS.md', 'CHANGELOG.md']) {
    const p = pieces(f, readFileSync(new URL(f, plugin), 'utf8'));
    assert.ok(p.length > 1, f);
    for (const x of p) assert.ok(x.body.length > 0, `${x.id} is empty`);
    if (f === 'SECURITY.md' || f === 'SUPPORT.md') assert.ok(p.some((x) => x.id === `${f}::По-русски`), f);
  }
});
