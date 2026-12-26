// A text cut at its marked words: what the rules ask to mend carries the wave, the rest stands as it is. The marks are listed in the order of the
// text, each is looked for after the one before it, so one sign («—») may be marked in three places.
export interface Piece { text: string; mark: boolean }
export function markedPieces(text: string, marks: readonly string[]): Piece[] {
  const out: Piece[] = [];
  let pos = 0;
  for (const m of marks) {
    const at = m ? text.indexOf(m, pos) : -1;
    if (at < 0) throw new Error(`the words «${m}» do not stand in «${text}» after the mark before them`);
    if (at > pos) out.push({ text: text.slice(pos, at), mark: false });
    out.push({ text: m, mark: true });
    pos = at + m.length;
  }
  if (pos < text.length) out.push({ text: text.slice(pos), mark: false });
  return out;
}
