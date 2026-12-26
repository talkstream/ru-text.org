import { defineCollection } from 'astro:content';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pieces, rewriteLinks } from './lib/plugin-md.ts';
import ANSWER from './data/answer.json';
import { adjustInnerHtml } from './lib/inner-html.ts';
import { markRussian } from './lib/ru-in-en.ts';
import { PLUGIN_REF } from './lib/site.ts';
import { href } from './lib/url.ts';

// The plugin repository is checked out (CI) or linked (local) at ./plugin-src, or at PLUGIN_DIR. The glob
// loader would only warn about a missing folder and build an empty collection, so this loader reads the
// files itself and a missing file stops the build.
const base = process.env.PLUGIN_DIR ?? './plugin-src';

// The plugin files whose text is shown on the site, cut into the whole file and its `##` and `###`
// sections (src/lib/plugin-md.ts) and rendered once.
export const PART_FILES = ['CHANGELOG.md', 'SECURITY.md', 'SUPPORT.md', 'PRIVACY_POLICY.ru.md', 'TERMS.ru.md', 'PRIVACY_POLICY.md', 'TERMS.md'] as const;
/** The files an English page shows whole: a Russian word in them carries its language. */
const ENGLISH: readonly string[] = ['PRIVACY_POLICY.md', 'TERMS.md'];
/** The policy and the terms are pages of the site in both languages: «Русская версия», “English version” and the policy named in the terms lead there. */
const OWN: Readonly<Record<string, string>> = { 'PRIVACY_POLICY.ru.md': href('/privacy/'), 'PRIVACY_POLICY.md': href('/en/privacy/'), 'TERMS.ru.md': href('/terms/'), 'TERMS.md': href('/en/terms/') };

const parts = defineCollection({
  loader: {
    name: 'plugin-parts',
    load: async ({ store, renderMarkdown }) => {
      store.clear();
      for (const file of PART_FILES) {
        const text = readFileSync(join(base, file), 'utf8');
        for (const piece of pieces(file, text)) {
          const rendered = await renderMarkdown(rewriteLinks(piece.body, file, PLUGIN_REF, OWN));
          const html = adjustInnerHtml(rendered.html);
          store.set({
            id: piece.id,
            data: { file, kind: piece.kind, heading: piece.heading },
            body: piece.body,
            rendered: { ...rendered, html: ENGLISH.includes(file) ? markRussian(html) : html },
          });
        }
      }
    },
  },
});

/** The two papers of the service one connects to by a button. They come from the repository of the service as they are (its tools/bumagi-na-sajt.mjs). */
export const SERVICE_FILES = ['PRIVACY.ru.md', 'TERMS.ru.md', 'PRIVACY.en.md', 'TERMS.en.md'] as const;
const service = defineCollection({
  loader: {
    name: 'service-papers',
    load: async ({ store, renderMarkdown }) => {
      store.clear();
      for (const file of SERVICE_FILES) {
        const [first = '', ...rest] = readFileSync(join('src/service', file), 'utf8').split('\n');
        const body = rest.join('\n').replaceAll('https://ru-text.org/', href('/'));
        const rendered = await renderMarkdown(body);
        store.set({ id: file, data: { heading: first.replace(/^# /, '') }, body, rendered: { ...rendered, html: adjustInnerHtml(rendered.html) } });
      }
    },
  },
});

/** Two recorded answers to one request, with the skill and without it, as they came (src/data/answer.json): /how/ shows them whole. */
const answers = defineCollection({
  loader: {
    name: 'recorded-answers',
    load: async ({ store, renderMarkdown }) => {
      store.clear();
      for (const id of ['with', 'without'] as const) {
        // CommonMark leaves a bold comma that touches a word as «**,**»: bold is said by its tag, the words and the signs stay as they came.
        const rendered = await renderMarkdown(ANSWER[id].replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>'));
        store.set({ id, data: {}, body: ANSWER[id], rendered: { ...rendered, html: adjustInnerHtml(rendered.html) } });
      }
    },
  },
});

export const collections = { parts, answers, service };
