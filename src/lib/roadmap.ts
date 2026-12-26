// The roadmap page: what follows from its data (src/data/roadmap.ts) and from the numbers that age
// (src/data/roadmap-facts.json, refreshed by `npm run roadmap:facts`). Pure functions, loaded by the tests as they are.
import facts from '../data/roadmap-facts.json' with { type: 'json' };
import * as data from '../data/roadmap.ts';
import { nwParts, ruDate } from './format.ts';

export type Locale = 'ru' | 'en';
export type Facts = typeof facts;
export { facts };
/** A release of the site is built with numbers not older than this. */
export const MAX_AGE_DAYS = 30;

const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** «24 декабря 2026 года» or “24 December 2026”; anything but a calendar date throws. */
export function longDate(iso: string, locale: Locale): string {
  const ru = `${ruDate(iso)}\u00A0года`;
  if (locale === 'ru') return ru;
  const [y, m, d] = iso.split('-').map(Number);
  return `${d}\u00A0${EN_MONTHS[m - 1]} ${y}`;
}

/** 2000 → «2 000» (no-break space) or “2,000”. */
export const grouped = (n: number, locale: Locale): string => String(n).replace(/\B(?=(\d{3})+$)/g, locale === 'ru' ? '\u00A0' : ',');

/** The text with its numbers in place. `date` is the date the sentence is about. An unknown or empty slot throws. */
export function fill(text: string, slots: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (_, name: string) => {
    if (!(name in slots)) throw new Error(`no value for {${name}} in «${text.slice(0, 40)}»`);
    return String(slots[name]);
  });
}

export interface Piece { text: string; href?: string; nw?: boolean }
/** `[text](address)` becomes a link; «ru-text» and «ИИ-…» are set unbroken; an address of mail or a handle is unbroken too. */
export function pieces(text: string): Piece[] {
  const out: Piece[] = [];
  const plain = (s: string) => nwParts(s).forEach((p, i) => {
    if (i % 2) out.push({ text: p, nw: true });
    else p.split(/(ИИ-[а-яё]+)/).forEach((q, j) => { if (q) out.push(j % 2 ? { text: q, nw: true } : { text: q }); });
  });
  text.split(/(\[[^\]]+\]\([^)\s]+\))/).forEach((part, i) => {
    if (i % 2 === 0) return plain(part);
    const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)!;
    out.push({ text: m[1], href: m[2], ...(/^\S+$/.test(m[1]) ? { nw: true } : {}) });
  });
  return out;
}

const parts = (v: string): number[] => {
  if (!/^\d+\.\d+(\.\d+)?$/.test(v)) throw new Error(`not a version: ${v}`);
  return v.split('.').map(Number);
};
/** Is the release line `line` («3.0») out when the newest release is `latest` («3.0.1»)? */
export function isOut(line: string, latest: string): boolean {
  const [a, b] = parts(line);
  const [x, y] = parts(latest);
  return x > a || (x === a && y >= b);
}

/** 'now' or 'will' for the station `i` of the path: the first is always reached, a station without a release never. */
export function state(i: number, latest: string = facts.latestRelease): 'now' | 'will' {
  const release = data.STATIONS[i]?.release;
  return i === 0 || (release !== undefined && isOut(release, latest)) ? 'now' : 'will';
}

/** Why the facts may not go into a release of the site today: too old, dated ahead, or the text is about an older line. */
export function factsProblems(f: Facts, today: Date): string[] {
  const out: string[] = [];
  const age = Math.floor((today.getTime() - Date.parse(`${f.numbersOn}T00:00:00Z`)) / 86_400_000);
  if (Number.isNaN(age)) out.push(`numbersOn is not a date: ${f.numbersOn}`);
  // One day ahead is the clock of another time zone, not a mistake.
  if (age < -1) out.push(`numbersOn is ahead of today: ${f.numbersOn}`);
  if (age > MAX_AGE_DAYS) out.push(`the numbers are ${age} days old (limit ${MAX_AGE_DAYS}): run \`npm run roadmap:facts\``);
  const line = f.latestRelease.split('.').slice(0, 2).join('.');
  if (line !== data.WRITTEN_FOR) out.push(`release ${f.latestRelease} is out and the text was written for ${data.WRITTEN_FOR}: read it again, then change WRITTEN_FOR in src/data/roadmap.ts`);
  if (new Set(f.places).size !== f.places.length) out.push('a place is counted twice');
  return out;
}

/** Every {ru, en} pair of the page with its path in the data; what a reader sees is made of these and of the facts. */
export function pairsOf(node: unknown = { ...data }, path = ''): { path: string; ru: string; en: string }[] {
  if (node === null || typeof node !== 'object') return [];
  const o = node as Record<string, unknown>;
  if (typeof o.ru === 'string' || typeof o.en === 'string') return [{ path, ru: String(o.ru ?? ''), en: String(o.en ?? '') }];
  return Object.entries(o).flatMap(([k, v]) => pairsOf(v, path ? `${path}.${k}` : k));
}
