// Every number the site says about checking the skill, in one place, each group with its source. The pages take them from here only.
// `benefit` is the number of the final comparison of 3.0, with the skill and without it: while it is null the page keeps an empty place for
// it with a mark, and a release build stops (src/lib/pending.ts), as it does on src/data/company.ts.
import type { Pending } from '../lib/pending.ts';
import { RELEASE } from './install-checks.ts';

export const MODEL = 'Claude Sonnet 5.6';

/** The open set, the last full run. Source: 35 recorded answers of `ru-check` 2.12.0, one a text, 24.12.2026 (journal of the measurement of
 * 2.12.0, the folder of the final text), counted by its score.py against the places marked in expected.md. */
export const FULL_RUN = {
  version: '2.12.0', on: '2026-12-24', texts: 35,
  /** Texts where the mistakes are marked in advance: 27 with a list of places the program counts, 3 with the places told in words. */
  marked: 30,
  /** Texts with a list of places that must be found, the places, and what the check named. */
  keyed: 27, places: 156, found: 141, keyedWhole: 20,
  /** Clean texts: every remark there is a false one. */
  clean: 5, cleanRemarks: 0,
  /** Cases 23, 26 and 35: their places are told in words, score.py does not count them. */
  unlisted: 3,
  /** The worst text: case 28, numbers written in words. */
  worst: { file: 'tools/golden/28-numerals-approximation', places: 5, found: 0 },
} as const;

/** The closed set: 12 long texts, one model, with the skill and without it. Source: journal of the measurement of 3.1, entries of 25.12.2026,
 * the independent check of the result (`fixed`: planted mistakes of the norm that are gone from the corrected text; `extra`: remarks
 * outside the planted places, acceptable and harmful together, 22 + 6 and 12 + 2). */
export const COMPARED = {
  version: '2.12.0', on: '2026-12-25', texts: 12, places: 280,
  fixed: { with: 280, without: 278 },
  /** The two counts of `fixed` differ by no more than chance gives: the page says so in words, prints neither, and the site never says that more
   * is found or fixed with the skill (the final measurement, 25.12.2026). */
  extra: { with: 28, without: 14 },
} as const;

export interface Benefit { version: string; on: string; text: string }
/** Step 3.8 of the plan fills it: one sentence with the number, the version and the day. */
export const BENEFIT = null as Benefit | null;

export const measurePending = (benefit: Benefit | null = BENEFIT): Pending[] =>
  (benefit ? [] : [{ id: 'benefit', what: 'число пользы навыка 3.0', waits: 'итоговый замер' }]);

const line = (version: string) => version.split('.').slice(0, 2).join('.');
/** The numbers belong to the release the site tells people to install: at 3.0 a run and a comparison of 2.12 are the past, and a release build
 * stops until the ones of that release stand here. */
export const runPending = (release: string = RELEASE, run: { version: string } = FULL_RUN, compared: { version: string } = COMPARED): Pending[] => [
  ...(line(release) === line(run.version) ? [] : [{ id: 'full-run', what: `прогон открытого набора: ${run.version} при выпуске ${release}`, waits: 'прогон этого выпуска' }]),
  ...(line(release) === line(compared.version) ? [] : [{ id: 'compared', what: `сравнение с\u00A0правилами и\u00A0без них: ${compared.version} при выпуске ${release}`, waits: 'сравнение этого выпуска' }]),
];
