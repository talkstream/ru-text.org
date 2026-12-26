import { defineCollection } from 'astro:content';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pieces, rewriteLinks } from './lib/plugin-md.ts';
import { adjustInnerHtml } from './lib/inner-html.ts';
import { PLUGIN_REF } from './lib/site.ts';

// The plugin repository is checked out (CI) or linked (local) at ./plugin-src, or at PLUGIN_DIR. The glob
// loader would only warn about a missing folder and build an empty collection, so this loader reads the
// files itself and a missing file stops the build.
const base = process.env.PLUGIN_DIR ?? './plugin-src';

// The plugin files whose text is shown on the site, cut into the whole file and its `##` and `###`
// sections (src/lib/plugin-md.ts) and rendered once.
export const PART_FILES = ['CHANGELOG.md', 'SECURITY.md', 'SUPPORT.md', 'PRIVACY_POLICY.ru.md', 'TERMS.ru.md'] as const;

const parts = defineCollection({
  loader: {
    name: 'plugin-parts',
    load: async ({ store, renderMarkdown }) => {
      store.clear();
      for (const file of PART_FILES) {
        const text = readFileSync(join(base, file), 'utf8');
        for (const piece of pieces(file, text)) {
          const rendered = await renderMarkdown(rewriteLinks(piece.body, file, PLUGIN_REF));
          store.set({
            id: piece.id,
            data: { file, kind: piece.kind, heading: piece.heading },
            body: piece.body,
            rendered: { ...rendered, html: adjustInnerHtml(rendered.html) },
          });
        }
      }
    },
  },
});

export const collections = { parts };
