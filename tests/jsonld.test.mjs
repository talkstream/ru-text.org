// JSON-LD of the home page: the body cannot close its <script> block, and every address carries the
// deployment base (review of 09.12: a preview build pointed the graph at the bare origin).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { homeGraph, jsonLdBody } from '../src/lib/jsonld.ts';

test('the body escapes < > & and still parses back to the same data', () => {
  const data = { description: 'a </script><script>alert(1)</script> & more' };
  const body = jsonLdBody(data);
  assert.doesNotMatch(body, /[<>&]/);
  assert.deepEqual(JSON.parse(body), data);
});

test('every address of the graph starts with the given root, base included', () => {
  const root = 'https://talkstream.github.io/ru-text.org-site/';
  for (const [locale, home] of [['ru', root], ['en', `${root}en/`]]) {
    const g = homeGraph(root, 'd', locale);
    const ids = g['@graph'].flatMap((n) => [n['@id'], n.url]);
    assert.equal(ids.length, 4);
    for (const v of ids) assert.ok(v.startsWith(root), v);
    // The site has one address, the skill the one of the page that tells of it; both pages speak of the same things.
    assert.deepEqual(g['@graph'].map((n) => n.url), [root, home]);
    assert.deepEqual(g['@graph'].map((n) => n['@id']), [`${root}#website`, `${root}#code`]);
  }
});
