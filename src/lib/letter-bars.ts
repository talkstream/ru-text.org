// A letter as bars, one for a word: the words are set as a typewriter sets them, a letter is a unit wide, a space is one too, and an empty line parts two
// paragraphs. src/components/pic/PicLetter.astro draws them.
export const COLUMNS = 40;
export interface Bar { x: number; line: number; long: number; red: boolean }

/** `mark`: the words at the head of a paragraph that are shown in red; words the letter does not begin a paragraph with throw. */
export function barsOf(letter: readonly string[], mark?: string, columns = COLUMNS): Bar[] {
  const out: Bar[] = [];
  let line = 0;
  let marked = false;
  for (const p of letter) {
    const red = mark !== undefined && p.startsWith(mark) ? mark.split(/\s+/).length : 0;
    marked ||= red > 0;
    let x = 0;
    p.split(/\s+/).forEach((w, i) => {
      if (x > 0 && x + w.length > columns) { x = 0; line += 1; }
      out.push({ x, line, long: Math.min(w.length, columns), red: i < red });
      x += w.length + 1;
    });
    line += 2;
  }
  if (mark !== undefined && !marked) throw new Error(`no paragraph of the letter begins with «${mark}»`);
  return out;
}
/** The lines the bars take. */
export const linesOf = (bars: readonly Bar[]): number => Math.max(...bars.map((b) => b.line)) + 1;
