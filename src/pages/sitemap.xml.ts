import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NOINDEX, PAGES } from '../lib/pages';
import { changelogDate, newestReadOn, pageEntries, sitemapXml, updatedDate } from '../lib/seo';
import { loadInstallPaths, pluginDir } from '../lib/install-paths';

// Only the dates that a plugin file states: the date of a policy, the newest release, the newest check of
// the install table. A page without such a date gets no <lastmod>, because a made-up date is worse than none.
const read = (file: string) => readFileSync(join(pluginDir(), file), 'utf8');
const lastmod = {
  install: newestReadOn(loadInstallPaths().map((r) => r['read-on'])),
  changelog: changelogDate(read('CHANGELOG.md')),
  privacy: updatedDate(read('PRIVACY_POLICY.ru.md')),
  terms: updatedDate(read('TERMS.ru.md')),
};
const lastmodEn = { ...lastmod, privacy: updatedDate(read('PRIVACY_POLICY.md')), terms: updatedDate(read('TERMS.md')) };

export const GET: APIRoute = ({ site }) => {
  const slugs = PAGES.map((p) => p.slug).filter((s) => !NOINDEX.includes(s));
  const xml = sitemapXml(pageEntries(site?.origin ?? '', import.meta.env.BASE_URL, slugs, lastmod, lastmodEn));
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
