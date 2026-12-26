// Dates as the Russian pages write them. U+00A0 is written by its escape, so the NBSP gate can read the file.
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

/** `2026-12-08` → `8 декабря 2026` (no-break spaces); anything but a calendar date in that form throws.
 * `breakYear`: the year may go to the next line (a narrow table cell); the day stays with its month. */
export function ruDate(iso: string, breakYear = false): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const month = m ? MONTHS[Number(m[2]) - 1] : undefined;
  if (!m || !month || Number(m[3]) < 1 || Number(m[3]) > 31) throw new Error(`not a date: ${iso}`);
  return `${Number(m[3])}\u00A0${month}${breakYear ? ' ' : '\u00A0'}${m[1]}`;
}

/** A number of the data files as English writes it: «3 200» with its thin space is 3,200. */
export const enNumber = (s: string): string => s.replace(/(?<=\d)[\u00A0\u202F ](?=\d{3}(?!\d))/g, ',');
/** Counts as Russian writes them, with a thin no-break space between the thousands: 85000 is «85 000». */
export const thousands = <K extends string>(counts: Record<K, number>): Record<K, string> =>
  Object.fromEntries(Object.entries<number>(counts).map(([k, n]) => [k, String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F')])) as Record<K, string>;
/** A price of src/data/company.ts for a reader abroad: the code of the currency, the same number, «от» as “from”. Nothing is converted. */
export function rub(value: string | null): string {
  const m = /^(от\u00A0)?([\d\u202F]+)\u00A0₽$/.exec(value ?? '');
  if (!m) throw new Error(`not a price in roubles: ${value}`);
  return `${m[1] ? 'from ' : ''}RUB\u00A0${enNumber(m[2])}`;
}

/** Text split so that every «ru-text», «ru-check», «ru-score», every word like «ИИ-текст», “AI-written”, «2-й» and «как-то» can be set unbroken: the odd items are these.
 * A name inside a longer word («ru-textbook», «xru-text») is not one — the same word boundaries as NAME in inner-html.ts. */
export function nwParts(s: string): string[] {
  return s.split(/((?<![\wА-Яа-яЁё-])(?:ru-(?:text|check|score)(?![\wА-Яа-яЁё])|ИИ-[а-яё]+|AI-[a-z]+|\d+-[а-яё]{1,3}(?![а-яё])|[а-яё]+-(?:то|либо|нибудь)(?![а-яё])))/);
}

/** The host of an address, as a link text: `https://docs.github.com/en/x` → `docs.github.com`. */
export function hostOf(url: string): string {
  return new URL(url).hostname;
}
