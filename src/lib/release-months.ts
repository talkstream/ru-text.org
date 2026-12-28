// The releases month by month, for the drawing of /changelog/: every month from the first release to the last has its column, an empty one too.
export interface Shipped { date: string; edits: boolean }
export interface Month { /** `2026-03` */ id: string; /** From the first of the month on: may the edits have changed with this release. */ releases: readonly boolean[] }

/** `newest` first, as CHANGELOG.md has them. */
export function monthsOf(newest: readonly Shipped[]): Month[] {
  if (!newest.length) throw new Error('no releases to draw');
  const old = [...newest].reverse();
  const at = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;
  const [from, to] = [at(old[0].date), at(old.at(-1)!.date)];
  if (old.some((r, i) => i && r.date < old[i - 1].date)) throw new Error('the releases of CHANGELOG.md are out of their order');
  return Array.from({ length: to - from + 1 }, (_, i) => {
    const id = `${Math.floor((from + i) / 12)}-${String(((from + i) % 12) + 1).padStart(2, '0')}`;
    return { id, releases: old.filter((r) => r.date.startsWith(id)).map((r) => r.edits) };
  });
}
