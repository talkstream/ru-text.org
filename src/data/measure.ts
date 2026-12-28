// Every number the site says about checking the skill, in one place, each group with its source. The pages take them from here only.
// A run or a comparison of an older line stops a release build (src/lib/pending.ts), as an unapproved price does.
import type { Pending } from '../lib/pending.ts';
import { RELEASE } from './install-checks.ts';

export const MODEL = 'Claude Sonnet 5.6';

/** The open set, the last full run. Source: 35 recorded answers of `ru-check` 3.0.0, one a text, 26.12.2026 (journal 9 of the measurement
 * of 3.8), counted by its score.py against the places marked in expected.md. */
export const FULL_RUN = {
  version: '3.0.0', on: '2026-12-26', texts: 35,
  /** Texts where the mistakes are marked in advance: 27 with a list of places the program counts, 3 with the places told in words. */
  marked: 30,
  /** Texts with a list of places that must be found, the places, and what the check named. */
  keyed: 27, places: 156, found: 145, keyedWhole: 22,
  /** Clean texts: every remark there is a false one; the one there is, in the words of the text and of the answer. */
  clean: 5, cleanRemarks: 1,
  extra: { file: 'tools/golden/22-carveouts-v3', was: 'мы так\u00A0же обсудили сроки', became: 'мы\u00A0также обсудили сроки' },
  /** Cases 23, 26 and 35: their places are told in words, score.py does not count them. */
  unlisted: 3,
  /** The worst text: case 17, written for a search engine. The check names the fault of the whole text and passes by the ones inside it. */
  worst: { file: 'tools/golden/17-neuroslop-search-addressee', places: 4, found: 1 },
} as const;

/** The closed set: 12 long texts, one model, with the skill 3.0.0 and without it. Source: journal 9 of the measurement of 3.8, 26.12.2026; the
 * answers without the skill are those of 25.12.2026, not run anew (`fixed`: planted mistakes of the norm that are gone from the corrected text;
 * `extra`: remarks outside the planted places, acceptable and harmful together, 20 + 10 and 12 + 2; 2.12.0 had 22 + 6). */
export const COMPARED = {
  version: '3.0.0', on: '2026-12-26', texts: 12, places: 280,
  fixed: { with: 280, without: 278 },
  /** The two counts of `fixed` differ by no more than chance gives: the page says so in words, prints neither, and the site never says that more
   * is found or fixed with the skill (the final measurement, 25.12.2026). */
  extra: { with: 30, without: 14, harmful: { with: 10, without: 2 } },
} as const;

/** Meaning lost in an edit: the full check of 2.12.2 and of 3.0.0 on 24 texts, one answer a text. `lost`: how many times three model judges marked it, `found`: remarks
 * in all. Source: CHANGELOG.md of the plugin, 3.0.0, «What changes in your edits» (tests/measure.test.mjs reads the sentence). `harmful`: of them, those the judges
 * found to do harm; measured on 26.12.2026. The build of 3.0 is of the day before. */
export const MEANING = {
  on: '2026-12-26', texts: 24, judges: 3,
  was: { version: '2.12.2', lost: 21, found: 181, harmful: 17 },
  now: { version: '3.0.0', lost: 7, found: 154, harmful: 19 },
} as const;

const line = (version: string) => version.split('.').slice(0, 2).join('.');
/** The numbers belong to the release the site tells people to install: at 3.0 a run and a comparison of 2.12 are the past, and a release build
 * stops until the ones of that release stand here. */
export const runPending = (release: string = RELEASE, run: { version: string } = FULL_RUN, compared: { version: string } = COMPARED): Pending[] => [
  ...(line(release) === line(run.version) ? [] : [{ id: 'full-run', what: `прогон открытого набора: ${run.version} при выпуске ${release}`, waits: 'прогон этого выпуска' }]),
  ...(line(release) === line(compared.version) ? [] : [{ id: 'compared', what: `сравнение с\u00A0правилами и\u00A0без них: ${compared.version} при выпуске ${release}`, waits: 'сравнение этого выпуска' }]),
];
