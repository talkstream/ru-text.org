// The pairs «Было — стало» with their rules, and the check that keeps them honest.
//
// The rule: «после» must follow from «до». A pair whose «после» brings a word
// that is neither in «до» nor in the quoted corpus line («следит Петрова» for a sentence that names no
// Petrova) shows the skill inventing facts, and is refused here, at build time and in the tests.
//
// What is checked, and only this:
//   1. «до» is found verbatim (whitespace folded) in the named plugin file: a golden case or a corpus line;
//   2. every marked span occurs in «до» exactly once;
//   3. every quoted corpus line is found verbatim in the named corpus file;
//   4. every word of «после» is a word of «до» or of a quoted corpus line, compared by a common prefix
//      of five letters, or of the whole shorter word (Russian inflection changes endings: «лицами» →
//      «лица», «контролировать» → «контролируют»); a word of three letters or fewer must match whole.
//      This is a guard against new words, not a proof of a good edit: the edit itself is reviewed by
//      a person and frozen by the hash test.
// It reads only this repository's own pairs: it applies no rule to outside text.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export type CorpusRef = { file: string; quote: string };

export type Pair = {
  id: string;
  area: string;
  source: { file: string; label: string };
  before: string;
  marks: string[];
  rule: string;
  refs: CorpusRef[];
  after: string;
};

const fold = (s: string) => s.replace(/[\s\u00a0\u202f]+/g, ' ').trim();
const words = (s: string) =>
  (s.toLowerCase().replace(/ё/g, 'е').match(/[\p{L}]+/gu) ?? []);
const PREFIX = 5;
const SHORT = 3;

const commonPrefix = (a: string, b: string) => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
};

export function newWords(after: string, allowed: string[]): string[] {
  const pool = allowed.flatMap(words);
  const whole = new Set(pool);
  return words(after).filter((w) => {
    if (w.length <= SHORT) return !whole.has(w);
    return !pool.some((u) => u.length > SHORT && commonPrefix(w, u) >= Math.min(PREFIX, w.length, u.length));
  });
}

function count(hay: string, needle: string): number {
  let n = 0;
  for (let i = hay.indexOf(needle); i >= 0; i = hay.indexOf(needle, i + needle.length)) n++;
  return n;
}

export function checkPair(p: Pair, read: (file: string) => string | undefined): string[] {
  const out: string[] = [];
  const src = read(p.source.file);
  if (src === undefined) out.push(`${p.id}: source file «${p.source.file}» is missing`);
  else if (!fold(src).includes(fold(p.before))) out.push(`${p.id}: «до» is not found verbatim in ${p.source.file}`);
  if (p.marks.length === 0) out.push(`${p.id}: no marked span`);
  for (const m of p.marks) {
    const n = count(p.before, m);
    if (n !== 1) out.push(`${p.id}: marked span «${m}» occurs ${n} times in «до», must be once`);
  }
  if (p.refs.length === 0) out.push(`${p.id}: no corpus line quoted`);
  for (const r of p.refs) {
    const text = read(r.file);
    if (text === undefined) out.push(`${p.id}: corpus file «${r.file}» is missing`);
    else if (!fold(text).includes(fold(r.quote))) out.push(`${p.id}: quote «${r.quote}» is not found in ${r.file}`);
  }
  const extra = newWords(p.after, [p.before, ...p.refs.map((r) => r.quote)]);
  if (extra.length) out.push(`${p.id}: «после» brings words absent from «до» and the quoted rule: ${extra.join(', ')}`);
  if (fold(p.after) === fold(p.before)) out.push(`${p.id}: «после» equals «до»`);
  return out;
}

export function checkPairs(pairs: readonly Pair[], pluginDir: string): string[] {
  const read = (file: string) => {
    try {
      return readFileSync(join(pluginDir, file), 'utf8');
    } catch {
      return undefined;
    }
  };
  const ids = new Set<string>();
  const out: string[] = [];
  for (const p of pairs) {
    if (ids.has(p.id)) out.push(`${p.id}: duplicate id`);
    ids.add(p.id);
    out.push(...checkPair(p, read));
  }
  return out;
}
