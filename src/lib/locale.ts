// The language of the page that is being built, for the parts both versions share: an address under /en/ is English, every other one Russian.
import type { Locale } from './pages';
import { href } from './url';

export const localeOf = (current: string | undefined): Locale => (current === 'en' ? 'en' : 'ru');
/** A page of the site in that language: `/install/#cursor` is `/en/install/#cursor` for an English reader. */
export const pathIn = (locale: Locale, path: string): string => href(locale === 'en' ? `/en${path}` : path);
