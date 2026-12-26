// What a page may show but a release may not carry: a price, a requisite or a text that nobody has approved yet.
// The build of the real site stops while anything waits. A build for showing (SITE_SHOW=1, `npm run build:show`) and a
// preview (another address or SITE_PREVIEW=1) go through, and every waiting thing carries its mark on the page.
// The check runs before the first page is built (astro.config.mjs), so a page that forgets its mark cannot slip past it.
import { isProduction } from './seo.ts';

export interface Pending {
  id: string;
  /** What it is, in the words of the person who decides. */
  what: string;
  /** What it waits for. */
  waits: string;
}

export function assertReleasable(list: readonly Pending[], site: URL | undefined, env: Record<string, string | undefined>): void {
  if (list.length === 0 || env.SITE_SHOW === '1' || !isProduction(site, env)) return;
  const lines = list.map((p) => `  - ${p.id}: ${p.what} (ждёт: ${p.waits})`).join('\n');
  throw new Error(`release build stopped, ${list.length} not approved:\n${lines}\nTo look at the site as it is: npm run build:show`);
}
