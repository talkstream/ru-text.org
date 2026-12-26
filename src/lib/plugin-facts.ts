// Facts the pages state about the plugin repository, read from its files at build time. Each one stops
// the build when the file no longer says it: a number written by hand goes stale without a sound.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** How many tells of AI-written text the README and the corpus name. */
export const TELLS = 17;

/** What a full check reads on every text (skills/ru-check/SKILL.md, «Check order», steps 1–4 and 6). */
export const ALWAYS_READ = ['typography.md', 'anti-patterns.md', 'info-style.md', 'editorial-punctuation.md', 'editorial-grammar.md', 'addenda.md'] as const;
/** What it opens when the text calls for it: interfaces, letters, a candidate for a tell. */
export const READ_ON_DEMAND = ['ux-writing.md', 'business-writing.md', 'addenda-constructions.md', 'addenda-marks.md', 'addenda-substance.md', 'addenda-voice.md'] as const;

export interface ContextKb { before: string; call: number; index: number; full: number; fullMost: number }

/** The size of what the skills put into the context, in kilobytes: the descriptions of the three, always there; the file of «вычитай» and
 * the index of the tells, which proofreading always opens; the full check, from the least to the most. */
export function contextKb(dir: string): ContextKb {
  const size = (f: string): number => readFileSync(join(dir, 'skills', f)).length;
  const kb = (n: number): number => Math.round(n / 1024);
  const ref = (names: readonly string[]): number => names.reduce((n, f) => n + size(`ru-text/references/${f}`), 0);
  const said = ['ru-text', 'ru-check', 'ru-score'].map((s) => {
    const m = /^description: >\n((?: {2}.*\n)+)/m.exec(readFileSync(join(dir, 'skills', s, 'SKILL.md'), 'utf8'));
    if (!m) throw new Error(`skills/${s}/SKILL.md has no folded description`);
    return Buffer.byteLength(m[1].replace(/\s+/g, ' ').trim());
  });
  const full = size('ru-check/SKILL.md') + ref(ALWAYS_READ);
  return {
    before: (said.reduce((a, b) => a + b, 0) / 1024).toFixed(1).replace('.', ','),
    call: kb(size('ru-text/SKILL.md')), index: kb(size('ru-text/references/addenda.md')),
    full: kb(full), fullMost: kb(full + ref(READ_ON_DEMAND)),
  };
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
