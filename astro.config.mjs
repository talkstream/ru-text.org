import { fileURLToPath } from 'node:url';
import { defineConfig, fontProviders } from 'astro/config';
import { PENDING } from './src/data/pending.ts';
import { LOCAL, PLATFORMS } from './src/data/russia.ts';
import { assertReleasable } from './src/lib/pending.ts';
import { rowProblems, siteProblems } from './src/lib/russia.ts';
import { NEVER } from './src/lib/tally.ts';

// The deployment base moves the whole site: on a *.github.io address it is the repository path,
// on ru-text.org it is '/'. A base without its address would write wrong canonical URLs, so
// SITE_BASE requires SITE_URL. Links are built by helpers, never by hand.
const base = process.env.SITE_BASE || '/';
if (base !== '/' && !process.env.SITE_URL) throw new Error('SITE_BASE is set without SITE_URL: canonical URLs would be wrong');
// SITE_URL is an origin only (scheme and host); the path belongs to SITE_BASE.
const siteUrl = new URL(process.env.SITE_URL || 'https://ru-text.org');
if (siteUrl.pathname !== '/' || siteUrl.search || siteUrl.hash) throw new Error(`SITE_URL must be an origin without a path, got ${siteUrl.href}; put the path into SITE_BASE`);

const golos = (file, unicodeRange) => ({
  weight: '400 900',
  style: 'normal',
  display: 'swap',
  unicodeRange: unicodeRange.split(', '),
  src: [`./src/assets/fonts/golos-text-${file}.woff2`],
});

// SITE_PREVIEW=1: a build for a preview host that sends its own CSP header with script-src 'self'
// (inline scripts refused whatever their hash): every script and stylesheet goes to a file.
const preview = process.env.SITE_PREVIEW === '1';

// A release never carries a price, a requisite or a text that waits for approval: the build stops before its first page.
const releasable = {
  name: 'releasable',
  hooks: { 'astro:config:setup': ({ command }) => { if (command === 'build') assertReleasable(PENDING, siteUrl, process.env); } },
};

// /russia/ says what the platforms say today, and no page names a way around a block. Any build stops, the one for showing too:
// before the first page on a day older than 30 days, after the last one on a word (src/lib/russia.ts).
const stopOn = (problems) => { if (problems.length) throw new Error(`the guard of /russia/ stopped the build:\n${problems.map((p) => `  - ${p}`).join('\n')}`); };
const russia = {
  name: 'russia',
  hooks: {
    'astro:config:setup': ({ command }) => { if (command === 'build') stopOn(rowProblems([...PLATFORMS, ...LOCAL])); },
    'astro:build:done': ({ dir }) => stopOn(siteProblems(fileURLToPath(dir))),
  },
};

export default defineConfig({
  integrations: [releasable, russia],
  site: siteUrl.origin,
  base,
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  build: { format: 'directory' },
  i18n: {
    defaultLocale: 'ru',
    locales: ['ru', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  // Static host: the policy is written into a <meta> tag with hashes of processed scripts and
  // styles. Only processed <script> is hashed: never write is:inline or style="" on a page.
  security: { csp: { directives: [...NEVER] } },
  // Shiki writes inline styles, which the hash policy would block; code blocks are plain <pre>.
  markdown: { syntaxHighlight: false },
  vite: { build: { assetsInlineLimit: preview ? 0 : undefined } },
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Golos Text',
      cssVariable: '--font-golos',
      fallbacks: ['system-ui', 'sans-serif'],
      options: {
        variants: [
          golos('cyrillic', 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116'),
          golos('cyrillic-ext', 'U+0460-048F, U+0492-04AF, U+04B2-052F, U+1C80-1C8A, U+20B4, U+2DE0-2DFF, U+A640-A69F, U+FE2E-FE2F'),
          golos('latin', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+20BD, U+2122, U+2190-2193, U+2212, U+2215, U+FEFF, U+FFFD'),
          golos('latin-ext', 'U+0100-0130, U+0132-0151, U+0154-02BA, U+02BD-02C5, U+02C7-02D9, U+02DB, U+02DD-02FF, U+1E00-1EFF, U+20A0-20AB, U+20AD-20B3, U+20B5-20BC, U+20BE-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF'),
        ],
      },
    },
  ],
});
