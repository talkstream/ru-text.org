// Facts the pages state about the plugin repository, read from its files at build time. Each one stops
// the build when the file no longer says it: a number written by hand goes stale without a sound.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TOKENS } from '../data/install-checks.ts';

/** How many tells of AI-written text the README and the corpus name. */
export const TELLS = 17;

/** What a full check reads on every text (skills/ru-check/SKILL.md, «Check order»): since 3.0 the four files of the AD rules too. */
export const ALWAYS_READ = ['typography.md', 'anti-patterns.md', 'info-style.md', 'editorial-punctuation.md', 'editorial-grammar.md', 'addenda.md', 'addenda-constructions.md', 'addenda-marks.md', 'addenda-substance.md', 'addenda-voice.md'] as const;
/** What it opens when the text calls for it: interfaces, letters. */
export const READ_ON_DEMAND = ['ux-writing.md', 'business-writing.md'] as const;

/** Tokens in a kilobyte of the reference files. Measured, not estimated from the letters: 232 recorded runs of ru-check on Claude Sonnet 5.6 have read
 * these very files, and the API gives the size of the context with every turn. The turn after the reading, less the turn before it, the text under
 * check and the words of the model, divided by the size of the files: 341 to 344 on the shortest texts (27.12.2026). */
export const TOKENS_PER_KB = 343;

/** The whole price of a full check in tokens, from the least it reads to the most: the skill itself and its reference files. To five thousand: the runs
 * differ by two or three per cent, and another model counts in tokens of its own. */
export function fullCheckTokens(dir: string, skill: number = Number(TOKENS.full.replace(/\D/g, ''))): { least: number; most: number } {
  const kb = (names: readonly string[]): number => names.reduce((n, f) => n + readFileSync(join(dir, 'skills/ru-text/references', f)).length, 0) / 1024;
  const round = (n: number): number => Math.round((skill + n * TOKENS_PER_KB) / 5000) * 5000;
  return { least: round(kb(ALWAYS_READ)), most: round(kb([...ALWAYS_READ, ...READ_ON_DEMAND])) };
}

export interface Tell { id: number; ru: string }

/** The files of the experience rules: the index and, since 3.0, the addenda-*.md files that hold the rules. */
export function addendaFiles(names: readonly string[]): string[] {
  return names.filter((n) => /^addenda(-[a-z]+)?\.md$/.test(n)).sort((a, b) => a.length - b.length || a.localeCompare(b));
}

/** The tells of the addenda files joined: `## AD-<n>. English title (русское название)`, n = 1…17, no gap, in any order. */
export function tellsOf(addenda: string): Tell[] {
  const found = [...addenda.matchAll(/^## AD-(\d+)\. .*?\(([^()]+)\)\s*$/gm)]
    .map((m) => ({ id: Number(m[1]), ru: m[2].trim() }))
    .filter((t) => t.id <= TELLS)
    .sort((a, b) => a.id - b.id);
  const ids = found.map((t) => t.id);
  const expected = Array.from({ length: TELLS }, (_, i) => i + 1);
  if (ids.join() !== expected.join()) {
    throw new Error(`the addenda files should name tells AD-1…AD-${TELLS} once each, found: ${ids.join(', ') || 'none'}`);
  }
  return found;
}

/** The reference files of each area of /rules/, whole; the AD rules lie in several. */
export const AREA_FILES = {
  typography: ['typography.md'], 'info-style': ['info-style.md', 'anti-patterns.md'], machine: 'addenda', grammar: ['editorial-grammar.md'],
  ux: ['ux-writing.md'], business: ['business-writing.md'], punctuation: ['editorial-punctuation.md'],
} as const;
export type Area = keyof typeof AREA_FILES;
/** What part of the reference each area takes, by its lines with words in them: a line is a rule, an example or an exception. */
export function areaShares(dir: string): Record<Area, number> {
  const ref = join(dir, 'skills/ru-text/references');
  const lines = (f: string) => readFileSync(join(ref, f), 'utf8').split('\n').filter((l) => /[\p{L}\p{N}]/u.test(l) && !/^#/.test(l)).length;
  const sizes = Object.entries(AREA_FILES).map(([id, files]) => [id, (files === 'addenda' ? addendaFiles(readdirSync(ref)) : files).reduce((n, f) => n + lines(f), 0)] as const);
  const all = sizes.reduce((n, [, size]) => n + size, 0);
  return Object.fromEntries(sizes.map(([id, size]) => [id, size / all])) as Record<Area, number>;
}

export interface Version { version: string; date: string; note: string }

/** `## [2.10.10] - 2026-10-18` and what follows the date on the same line, in the order the file has them. */
export function versionsOf(changelog: string): Version[] {
  return [...changelog.matchAll(/^## \[([^\]]+)\] - (\d{4}-\d{2}-\d{2})(?: — (.*))?$/gm)].map((m) => ({ version: m[1], date: m[2], note: m[3] ?? '' }));
}

/** The version of the plugin manifest, or undefined when the file does not state one. */
export function manifestVersion(dir: string): string | undefined {
  const v = (JSON.parse(readFileSync(join(dir, '.claude-plugin/plugin.json'), 'utf8')) as { version?: unknown }).version;
  return typeof v === 'string' && /^\d+\.\d+\.\d+/.test(v) ? v : undefined;
}
