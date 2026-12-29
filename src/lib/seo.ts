// Search and agent files of the site, as pure functions so that the tests load them as they are:
// robots.txt, sitemap.xml and llms.txt are written by the endpoints of src/pages from these.
import { ORIGIN } from './site.ts';

/** True only for the real site: a build for another address, or with SITE_PREVIEW=1, is not for indexing. */
export function isProduction(site: URL | undefined, env: Record<string, string | undefined>): boolean {
  return site?.origin === ORIGIN && env.SITE_PREVIEW !== '1';
}

/** `base` is the deployment base ('/' or '/path/'), `origin` the address of the build. */
export function siteUrl(origin: string, base: string, path: string): string {
  return `${origin}${base.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
}

// robots.txt: everything open. Search and answer robots (Googlebot, YandexBot, YandexAdditional,
// OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot, Claude-User) get no group of their own,
// so nothing closes them. Pages kept out of the index carry <meta name="robots" content="noindex">:
// closing them here would hide that tag from the crawler. No Host, Clean-param or Crawl-delay.
export function robotsTxt(origin: string, base: string): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl(origin, base, '/sitemap.xml')}\n`;
}

export interface SitemapEntry {
  /** Absolute address, equal to the canonical link of the page. */
  loc: string;
  /** W3C date (YYYY-MM-DD) that a plugin file states about itself, or absent. */
  lastmod?: string;
  /** The same page in the other languages, itself included; the pages carry the same set in their <head>. */
  alternates?: readonly { hreflang: string; href: string }[];
}

const xml = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// No priority and no changefreq: Google ignores them (SEO-AIO-2, sitemap item 5). The language alternates
// are written as the task of 4.3.2f asks, although SEO-AIO-2 item 6 calls a second way to say it
// unnecessary; the pages carry the same set in their <head>, so the two never disagree.
export function sitemapXml(entries: readonly SitemapEntry[]): string {
  const rows = entries.map((e) => {
    const alt = (e.alternates ?? []).map((a) => `\n    <xhtml:link rel="alternate" hreflang="${xml(a.hreflang)}" href="${xml(a.href)}"/>`).join('');
    return `  <url>\n    <loc>${xml(e.loc)}</loc>${e.lastmod ? `\n    <lastmod>${xml(e.lastmod)}</lastmod>` : ''}${alt}\n  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${rows.join('\n')}\n</urlset>\n`;
}

const MONTHS: Record<string, string> = {
  января: '01', февраля: '02', марта: '03', апреля: '04', мая: '05', июня: '06',
  июля: '07', августа: '08', сентября: '09', октября: '10', ноября: '11', декабря: '12',
};

const MONTHS_EN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
MONTHS_EN.forEach((m, i) => { MONTHS[m] = String(i + 1).padStart(2, '0'); });

/** «**Обновлено:** 8 декабря 2026 года», «**Last updated:** 8 December 2026» → 2026-12-08, or undefined when the file states no such date. */
export function updatedDate(text: string): string | undefined {
  const m = /(?:Обновлено|Last updated):\*{0,2}\s+(\d{1,2})\s+([а-яa-z]+)\s+(\d{4})/i.exec(text);
  const month = m && MONTHS[m[2].toLowerCase()];
  return m && month ? `${m[3]}-${month}-${m[1].padStart(2, '0')}` : undefined;
}

/** The newest date among the `## [x.y.z] - YYYY-MM-DD` headings of a changelog. */
export function changelogDate(text: string): string | undefined {
  const dates = [...text.matchAll(/^## \[[^\]]+\] - (\d{4}-\d{2}-\d{2})/gm)].map((m) => m[1]);
  return dates.sort().at(-1);
}

/** The newest `read-on` date of the install table, ISO as the file writes it. */
export function newestReadOn(dates: readonly string[]): string | undefined {
  return dates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().at(-1);
}

export interface LlmsInput {
  origin: string;
  base: string;
  description: string;
  /** What ru-text is not, one sentence. */
  notDetector: string;
  /** The install sentence, word for word: it is copied into an agent. */
  phrase: string;
  /** The version the plugin manifest states, if it can be read. */
  version?: string;
  repo: string;
  chatgptCard: string;
  /** Files of the plugin repository on GitHub at a ref (.../blob/<ref>). */
  fileBase: string;
}

// llms.txt (llmstxt.org): an H1, a quote with the description, then H2 lists of links. No corpus, no
// citations of the reference files, no llms-full.txt.
export function llmsTxt(i: LlmsInput): string {
  const u = (p: string) => siteUrl(i.origin, i.base, p);
  return `# ru-text

> ${i.description}

${i.notDetector}${i.version ? `\n\nVersion in the plugin manifest: ${i.version}.` : ''}

Every page of the site below is also there in Russian, at the same address without \`/en\`.

## Install

Give this sentence to your AI agent; in most cases it is enough.

\`\`\`
${i.phrase}
\`\`\`

- [Install, in English](${u('/en/install/')}): folder paths and commands, platform by platform, each with its source
- [Установка, по-русски](${u('/install/')}): the same page in Russian
- [ChatGPT plugin card](${i.chatgptCard}): installing in ChatGPT and Codex needs no sentence
- [Check a paragraph](${u('/en/check/')}): paste up to 1,500 characters of Russian text and see the edits, nothing to install
- [Connect the ru-text server](${u('/en/connect/')}): an MCP server without a neural network, for exact typography and dictionaries; how to connect it in each program

## How it works

- [How ru-text works](${u('/en/how/')}): what to ask and what comes back, how to keep the rules always on, what they do not check, how accurate they are and where they err

## Rules

- [Rules for Russian text](${u('/en/rules/')}): seven topics with an example each, a table of typography, the sources
- [Tells of AI-written Russian text](${u('/en/ai-text/')}): 17 tells, each with an example, an edit and the case where it is not a tell

## Roadmap

- [Roadmap](${u('/en/roadmap/')}): what works today and what the next releases will bring; directions, not dates

## Source

- [Repository](${i.repo}): the skills, the reference files and the checks, MIT licence
- [README.en.md](${i.fileBase}/README.en.md): the project in English
- [INSTALL.en.md](${i.fileBase}/INSTALL.en.md): installing by hand, platform by platform

## Optional

- [What is new in ru-text 3.0](${u('/en/new/')}): six changes from 2.0 to 3.0, each before and after
- [Changelog](${u('/en/changelog/')})
- [Privacy policy](${u('/en/privacy/')})
- [Terms of use](${u('/en/terms/')})
- [Security and data](${u('/en/security/')}): where the text goes, what the skills may do on the machine, how to report a vulnerability
- [Support](${u('/en/support/')})
`;
}

/**
 * The entries of sitemap.xml: the home page and every indexable page in both languages. The address is
 * the canonical link of the page (`getAbsoluteLocaleUrl` writes the same one). A date is written only
 * for a page whose plugin file states one: the policy and the terms have a file in each language, so `lastmodEn` may differ.
 */
export function pageEntries(origin: string, base: string, slugs: readonly string[], lastmod: Readonly<Record<string, string | undefined>>, lastmodEn = lastmod): SitemapEntry[] {
  const out: SitemapEntry[] = [];
  for (const slug of ['', ...slugs]) {
    const date = lastmod[slug];
    const ru = siteUrl(origin, base, slug ? `/${slug}/` : '/');
    const en = siteUrl(origin, base, slug ? `/en/${slug}/` : '/en/');
    // The same set as the <link rel="alternate"> tags of Base.astro: both languages and x-default (the Russian page).
    const alternates = [{ hreflang: 'ru', href: ru }, { hreflang: 'en', href: en }, { hreflang: 'x-default', href: ru }];
    out.push({ loc: ru, ...(date ? { lastmod: date } : {}), alternates });
    out.push({ loc: en, ...(lastmodEn[slug] ? { lastmod: lastmodEn[slug] } : {}), alternates });
  }
  return out;
}
