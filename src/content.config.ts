import { defineCollection } from 'astro:content';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pieces, rewriteLinks } from './lib/plugin-md.ts';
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

export const collections = { parts };
