// The counter of the site: what a release build knows of it. It counts what is done on a page and not who does it: an event is a few words of the
// contract (src/data/tally.json, the same file the server has), and the server refuses anything else. The script is src/lib/tally-client.ts, what is
// said of it to a reader is the section «Сайт» of the privacy policy, and scripts/check-tally.mjs looks at every built page.
import TALLY from '../data/tally.json' with { type: 'json' };
import { isProduction } from './seo.ts';

export { TALLY };
export const TALLY_ADDRESS = 'https://go.ru-text.org/n';

/** Only a release speaks to the counter: a build for showing, a preview and a page on a developer's machine have no address and send nothing. */
export const tallyAddress = (site: URL | undefined, env: Record<string, string | undefined>): string | undefined =>
  (isProduction(site, env) && env.SITE_SHOW !== '1' ? TALLY_ADDRESS : undefined);

/**
 * What no page of the site does, said to the browser (astro.config.mjs): a form or a picture carries a text away as well as a script does, and `connect-src`
 * knows nothing of them.
 */
export const NEVER = ["default-src 'self'", "form-action 'none'", "img-src 'self'", "media-src 'self'", "frame-src 'none'", "object-src 'none'", "base-uri 'none'"] as const;

/** The connections a page may open: the counter, what the page itself asks (/check/), or none at all. */
export const connectSrc = (...addresses: readonly (string | undefined)[]): `connect-src ${string}` =>
  `connect-src ${addresses.filter((a) => a !== undefined).join(' ') || "'none'"}`;

/** What the contract calls a page: `path` is the one of Base.astro. A page the contract does not name is not counted. */
export function tallyPage(path: string, indexable: boolean): string | undefined {
  const name = path.replace(/\/$/, '') || (indexable ? 'home' : '404');
  return TALLY.page.includes(name) ? name : undefined;
}
