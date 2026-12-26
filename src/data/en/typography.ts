// The rows of the table of typography (src/data/typography.ts) in English. The samples stay as the skill has them: they are Russian text.
import type { NAMES } from '../typography.ts';

export const NAMES_EN: Readonly<Record<keyof typeof NAMES, string>> = {
  'Primary quotes: guillemets': 'Quotation marks: guillemets, «\u00A0»',
  'Nested quotes: lapki': 'Quotation marks inside quotation marks: „\u00A0“',
  'Em dash, NBSP before it': 'An em dash, with a non-breaking space before it',
  'En dash for ranges, no spaces': 'A range: an en dash without spaces',
  'NBSP after single-letter words': 'A non-breaking space after «в», «к», «с» and other one-letter words',
  'Ellipsis: single character': 'An ellipsis is one character',
  'Digit groups with thin spaces': 'A thin space between groups of digits',
  'Decimal comma (not dot)': 'A comma as the decimal separator',
  'Ordinal with hyphen': 'An ordinal number: with a hyphen',
  'Numero sign': 'The number sign is №',
  'Abbreviations with NBSP': 'Abbreviations: with a non-breaking space',
  'Ruble sign after number, NBSP': 'The rouble sign: after the number, with a space',
  'Percent glued (non-GOST)': 'The percent sign: right after the number',
};
/** What the eye cannot see in the sample, told in words. */
export const SEEN_EN: Readonly<Record<string, { wrong: string; right: string }>> = {
  'NBSP after single-letter words': { wrong: '«в» is left at the end of a line', right: '«в\u00A0начале» stays together' },
};
