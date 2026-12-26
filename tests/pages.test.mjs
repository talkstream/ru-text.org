// One name for a page, from one place (src/lib/pages.ts): no page types the name of another by hand, and every title fits a line of the search.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { FOOTER, LEGAL, MENU, NAV, PAGES, SEO, title } from '../src/lib/pages.ts';

const plain = (s) => s.replace(/\u00a0|&nbsp;/g, ' ').replace(/<[^>]+>/g, '');
const sources = ['src/pages', 'src/pages/en', 'src/components'].flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.astro')).map((f) => `${d}/${f}`));

test('every page has a name of its own in both languages, and one place in the footer', () => {
  for (const l of ['ru', 'en']) assert.equal(new Set(PAGES.map((p) => p[l])).size, PAGES.length);
  const listed = [...FOOTER.flatMap((g) => g.links), ...LEGAL];
  assert.equal(new Set(listed).size, listed.length);
  assert.deepEqual([...listed].sort(), PAGES.map((p) => p.slug).filter((s) => s !== 'dashboard').sort());
  assert.deepEqual(NAV.filter((s) => MENU.includes(s)), []);
  assert.throws(() => title('nowhere', 'ru'), /unknown page/);
});

for (const locale of ['ru', 'en']) test(`every title is one of its own, names the site, is not the name of the page and fits 62 characters: ${locale}`, () => {
  const titles = Object.entries(SEO).map(([slug, s]) => [slug, plain(s[locale].title)]);
  assert.equal(new Set(titles.map(([, t]) => t)).size, titles.length);
  for (const [slug, t] of titles) {
    assert.match(t, /ru-text/, slug);
    assert.ok(t.length <= 62, `${slug}: ${t.length} characters in «${t}»`);
    if (slug !== 'home') assert.notEqual(t, plain(title(slug, locale)), slug);
    assert.ok(SEO[slug][locale].description.length <= 180, `${slug}: the description has ${SEO[slug][locale].description.length} characters`);
  }
});

// The names a page may write by itself: its own words that happen to be a name (an area of the rules is called as the page of the signs).
test('a link to a page by its name goes through Page.astro or Go.astro, never by hand', () => {
  const hand = [];
  for (const file of sources) {
    const text = plain(readFileSync(file, 'utf8').replace(/<Page [^>]*\/>|<Go [^>]*\/>/g, ''));
    for (const { slug, ru, en } of PAGES) for (const name of [`«${plain(ru)}»`, `>${en}</a>`]) if (text.includes(name)) hand.push(`${file}: ${name} (${slug})`);
  }
  assert.deepEqual(hand, []);
  // red: the same words typed by hand are found
  assert.ok(plain('на&nbsp;странице <a href="/how/">«Как это работает»</a>').includes(`«${plain(title('how', 'ru'))}»`));
});
