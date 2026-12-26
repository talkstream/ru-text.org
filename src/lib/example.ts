// The example paragraph of the home page, and the check that keeps it honest:
//   1. every marked place stands in «before» exactly once, in reading order, and no two overlap;
//   2. «after» is «before» with exactly the listed edits and nothing else (no-break spaces apart);
//   3. the quoted line stands in the named corpus file, and a rule number names a rule of that same file.
// It reads only this repository's own paragraph: it applies no rule to outside text.
export interface Spot {
  mark: string;
  to: string;
  /** The number of the rule; absent where the corpus lists the case in a table without numbers. The page does not print it. */
  rule?: string;
  /** Where the site tells about this rule: an address on /rules/. */
  at: string;
  name: string;
  why: string;
  ref: { file: string; quote: string };
}
export interface Example { before: string; spots: readonly Spot[]; after: string }
export interface Part { text: string; spot?: number }

const fold = (s: string): string => s.replace(/[\s\u00A0\u202F]+/g, ' ').trim();

/** «before» cut into plain pieces and marked places; `spot` is the index of the place. */
export function partsOf(e: Example): Part[] {
  const out: Part[] = [];
  let pos = 0;
  e.spots.forEach((s, i) => {
    const at = e.before.indexOf(s.mark, pos);
    if (at < 0 || e.before.indexOf(s.mark) !== e.before.lastIndexOf(s.mark)) throw new Error(`example: «${s.mark}» must stand once, after the place before it`);
    if (at > pos) out.push({ text: e.before.slice(pos, at) });
    out.push({ text: s.mark, spot: i });
    pos = at + s.mark.length;
  });
  if (pos < e.before.length) out.push({ text: e.before.slice(pos) });
  return out;
}

export interface Piece { text: string; changed: boolean }
/** «after» cut into what stayed and what the edits brought, in reading order; an edit that is not there stops the build. */
export function changesOf(e: Example): Piece[] {
  const out: Piece[] = [];
  let pos = 0;
  for (const s of e.spots) {
    const at = e.after.indexOf(s.to, pos);
    if (at < 0) throw new Error(`example: the edit «${s.to}» is not in «after»`);
    if (at > pos) out.push({ text: e.after.slice(pos, at), changed: false });
    out.push({ text: s.to, changed: true });
    pos = at + s.to.length;
  }
  if (pos < e.after.length) out.push({ text: e.after.slice(pos), changed: false });
  return out;
}

export function exampleProblems(e: Example, read: (file: string) => string | undefined): string[] {
  const out: string[] = [];
  let parts: Part[];
  try { parts = partsOf(e); } catch (err) { return [(err as Error).message]; }
  const made = parts.map((p) => (p.spot === undefined ? p.text : e.spots[p.spot].to)).join('');
  if (fold(made) !== fold(e.after)) out.push(`example: «after» is not «before» with the listed edits: «${fold(made)}»`);
  for (const s of e.spots) {
    const text = read(s.ref.file);
    if (text === undefined) { out.push(`example: no file ${s.ref.file}`); continue; }
    if (!fold(text).includes(fold(s.ref.quote))) out.push(`example: «${s.ref.quote}» is not in ${s.ref.file}`);
    if (s.rule && !text.split('\n').some((l) => l.startsWith(`${s.rule}. `) || l.startsWith(`## ${s.rule}. `))) out.push(`example: no rule ${s.rule} in ${s.ref.file}`);
  }
  return out;
}
