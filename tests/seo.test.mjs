// robots.txt, sitemap.xml and llms.txt are written by the endpoints of src/pages from these pure functions.
// The endpoints themselves need Astro (import.meta.env); what they print is checked after the build by
// scripts/check-seo.mjs, whose red cases are in tests/gates.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { robotsTxt, sitemapXml, pageEntries, llmsTxt, siteUrl, isProduction, updatedDate, changelogDate, newestReadOn } from '../src/lib/seo.ts';

test('siteUrl: origin, base and path join with one slash, for the root and for a subdirectory base', () => {
  assert.equal(siteUrl('https://ru-text.org', '/', '/sitemap.xml'), 'https://ru-text.org/sitemap.xml');
  assert.equal(siteUrl('https://ru-text.org', '/docs/x/', '/en/install/'), 'https://ru-text.org/docs/x/en/install/');
  assert.equal(siteUrl('https://ru-text.org', '/', 'a/'), 'https://ru-text.org/a/');
});

test('isProduction: only the real origin without SITE_PREVIEW is indexed', () => {
  const real = new URL('https://ru-text.org');
  assert.equal(isProduction(real, {}), true);
  assert.equal(isProduction(real, { SITE_PREVIEW: '1' }), false);
  assert.equal(isProduction(new URL('https://example.github.io'), {}), false);
  assert.equal(isProduction(undefined, {}), false);
});

test('robots.txt: everything open, the sitemap by its absolute address; no group names any crawler', () => {
  const text = robotsTxt('https://ru-text.org', '/');
  assert.equal(text, 'User-agent: *\nAllow: /\n\nSitemap: https://ru-text.org/sitemap.xml\n');
  assert.doesNotMatch(text, /Disallow/i);
  for (const bot of ['Claude-SearchBot', 'Claude-User', 'OAI-SearchBot', 'PerplexityBot', 'YandexAdditional', 'Googlebot', 'YandexBot', 'ChatGPT-User']) {
    assert.doesNotMatch(text, new RegExp(bot));
  }
  assert.match(robotsTxt('https://ru-text.org', '/docs/x/'), /Sitemap: https:\/\/ru-text\.org\/docs\/x\/sitemap\.xml/);
  assert.doesNotMatch(text, /^(Host|Clean-param|Crawl-delay)/im);
});

test('sitemap: absolute addresses with the base, the alternates of both languages and x-default, no priority', () => {
  const entries = pageEntries('https://ru-text.org', '/docs/x/', ['install', 'privacy'], { privacy: '2026-12-08', install: undefined });
  const xml = sitemapXml(entries);
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs, [
    'https://ru-text.org/docs/x/', 'https://ru-text.org/docs/x/en/',
    'https://ru-text.org/docs/x/install/', 'https://ru-text.org/docs/x/en/install/',
    'https://ru-text.org/docs/x/privacy/', 'https://ru-text.org/docs/x/en/privacy/',
  ]);
  const dates = (x) => [...x.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map((m) => `${m[1].replace('https://ru-text.org/docs/x/', '/')} ${m[2]}`);
  assert.deepEqual(dates(xml), ['/privacy/ 2026-12-08', '/en/privacy/ 2026-12-08']);
  // The policy has a file in each language, and each states its own day.
  assert.deepEqual(dates(sitemapXml(pageEntries('https://ru-text.org', '/docs/x/', ['install', 'privacy'], { privacy: '2026-12-08' }, { privacy: '2026-12-09' }))), ['/privacy/ 2026-12-08', '/en/privacy/ 2026-12-09']);
  assert.equal([...xml.matchAll(/hreflang="x-default" href="https:\/\/ru-text\.org\/docs\/x\/(install\/)?"/g)].length >= 2, true);
  assert.match(xml, /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/);
  assert.doesNotMatch(xml, /priority|changefreq/);
});

test('sitemap: a date appears only where one is given, and an address is escaped', () => {
  const xml = sitemapXml([{ loc: 'https://ru-text.org/a?b=1&c=2' }]);
  assert.match(xml, /<loc>https:\/\/ru-text\.org\/a\?b=1&amp;c=2<\/loc>/);
  assert.doesNotMatch(xml, /lastmod/);
});

test('dates of the plugin files: the policy date, the newest release, the newest check', () => {
  assert.equal(updatedDate('**Обновлено:** 8 декабря 2026 года · x'), '2026-12-08');
  assert.equal(updatedDate('**Обновлено:** 1 января 2027 года'), '2027-01-01');
  assert.equal(updatedDate('**Last updated:** 8 December 2026 · x'), '2026-12-08');
  assert.equal(updatedDate('Last updated: 1 May 2027'), '2027-05-01');
  assert.equal(updatedDate('Last updated: 8 Foo 2026'), undefined);
  assert.equal(changelogDate('## [2.0.0] - 2026-07-30\n## [2.10.10] - 2026-10-18\n## [1.0.0] - 2026-03-29'), '2026-10-18');
  assert.equal(changelogDate('nothing here'), undefined);
  assert.equal(newestReadOn(['2026-12-08', '2026-11-01', 'bad', '']), '2026-12-08');
  assert.equal(newestReadOn([]), undefined);
});

const llmsInput = {
  origin: 'https://ru-text.org', base: '/', description: 'A skill.', notDetector: 'Not a detector.', phrase: 'Установи навык X.',
  version: '2.10.10', repo: 'https://github.com/talkstream/ru-text', chatgptCard: 'https://chatgpt.com/plugins/plugins_abc',
  fileBase: 'https://github.com/talkstream/ru-text/blob/main',
};

test('llms.txt: an H1 first, a quote, the sentence in a code block, absolute links, the Optional section last', () => {
  const text = llmsTxt(llmsInput);
  assert.match(text, /^# ru-text\n\n> A skill\.\n/);
  assert.match(text, /```\nУстанови навык X\.\n```/);
  assert.match(text, /\[Install, in English\]\(https:\/\/ru-text\.org\/en\/install\/\)/);
  assert.match(text, /\[README\.en\.md\]\(https:\/\/github\.com\/talkstream\/ru-text\/blob\/main\/README\.en\.md\)/);
  assert.match(text, /\/en\/ai-text\/\): 17 tells/);
  assert.ok(text.indexOf('## Optional') > text.indexOf('## Source'));
  assert.match(text, /Version in the plugin manifest: 2\.10\.10\./);
  assert.doesNotMatch(llmsTxt({ ...llmsInput, version: undefined }), /Version in the plugin manifest/);
  assert.match(llmsTxt({ ...llmsInput, base: '/docs/x/' }), /\]\(https:\/\/ru-text\.org\/docs\/x\/en\/how\/\)/);
});
