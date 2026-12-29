// The pages the laws of a page are read on, taken from the map of the site: a list written by hand let /connect/ and /law/ go out unread by four of them (28.12.2026).
import { PAGES } from '../src/lib/pages';

/** Every page a reader comes to, by its Russian address; the paused cabinet is not one of them. */
export const SITE: readonly string[] = ['', ...PAGES.filter((p) => p.slug !== 'dashboard').map((p) => `${p.slug}/`)];
