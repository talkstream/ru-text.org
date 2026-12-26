// The pairs of the seventeen tells (src/data/tells.ts) against the plugin's files: a pair is one row of a table «Wrong | Correct», a lawful
// example is one cell of a table «Acceptable | Reason», and a carve-out told in our own words names the line of the rule it retells.
import { TELLS, type Tell } from './plugin-facts.ts';

export interface TellPair {
  id: number;
  /** The name the skill gives the tell in its answer: the words in brackets of the rule's heading. */
  called: string;
  before: string;
  after: string;
  /** The corpus answers with a fact that is not in «Было»: the author has to give it. */
  fact?: true;
  /** When the device is lawful, in our words; ends with a colon when an example follows. */
  keep: string;
  /** A lawful example of the corpus, word for word. */
  example?: string;
  /** Lines of the rule that `keep` retells, for the carve-outs without an example. */
  basis?: readonly string[];
}

export const fold = (s: string): string => s.replace(/[\s\u00a0\u202f]+/g, ' ').trim();

/** The text of one rule: from its heading to the next one. */
export function ruleText(addenda: string, id: number): string {
  const m = new RegExp(`^## AD-${id}\\. [\\s\\S]*?(?=^## |(?![\\s\\S]))`, 'm').exec(addenda);
  return m ? fold(m[0]) : '';
}

export function tellProblems(pairs: readonly TellPair[], addenda: string): string[] {
  const out: string[] = [];
  const ids = pairs.map((p) => p.id).join();
  if (ids !== Array.from({ length: TELLS }, (_, i) => i + 1).join()) out.push(`the pairs should be AD-1…AD-${TELLS} in order, found: ${ids || 'none'}`);
  for (const p of pairs) {
    const rule = ruleText(addenda, p.id);
    const says = (s: string): boolean => rule.includes(fold(s));
    if (!rule) out.push(`AD-${p.id}: no such rule`);
    else if (!says(`| ${p.before} | ${p.after} |`)) out.push(`AD-${p.id}: the pair «${p.before}» is not a row of the rule`);
    if (!p.example && !p.basis?.length) out.push(`AD-${p.id}: the carve-out has neither an example nor a line of the rule`);
    if (p.example && !says(`| ${p.example} |`)) out.push(`AD-${p.id}: the lawful example «${p.example}» is not in the rule`);
    if (Boolean(p.example) !== p.keep.endsWith(':')) out.push(`AD-${p.id}: a colon and an example go together`);
    for (const b of p.basis ?? []) if (!says(b)) out.push(`AD-${p.id}: the rule does not say «${b}»`);
  }
  return out;
}

/** The names on the page against the ones the skill gives the tells in its answers (`tellsOf`). */
export function nameProblems(pairs: readonly TellPair[], tells: readonly Tell[]): string[] {
  return pairs.flatMap((p) => {
    const name = tells.find((t) => t.id === p.id)?.ru ?? '';
    return fold(name) === fold(p.called) ? [] : [`AD-${p.id}: the skill calls it «${name}», not «${p.called}»`];
  });
}
