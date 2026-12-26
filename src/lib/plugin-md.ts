// Pure helpers that cut a Markdown file of the plugin repository into the pieces the pages show:
// the whole file without its h1, and each `##` and `###` section. No Astro imports here, so the unit
// tests load this file as it is. (Taken from the stopped branch wip-4.3.2f and cut down: block pieces
// are not used by any page.)
export interface Piece {
  id: string;
  kind: 'file' | 'h2' | 'h3';
  /** The heading text of the section; for the whole file, its h1. */
  heading: string;
  /** The Markdown of the piece without its own heading line. */
  body: string;
}

export const GITHUB = 'https://github.com/talkstream/ru-text';

/** The id under which one piece is stored in the collection. */
export const pieceId = (file: string, ...path: string[]): string => [file, ...path].join('::');

const HEADING = /^(#{1,3}) +(.+?) *$/;
const FENCE = /^ {0,3}(```|~~~)/;

/** Lines of a file with the heading level of each line (0 for text), code fences respected. */
function scan(text: string): { line: string; level: number; title: string }[] {
  let fenced = false;
  return text.split(/\r?\n/).map((line) => {
    if (FENCE.test(line)) fenced = !fenced;
    const m = fenced ? null : HEADING.exec(line);
    return { line, level: m ? m[1].length : 0, title: m ? m[2] : '' };
  });
}

export function pieces(file: string, text: string): Piece[] {
  const rows = scan(text);
  const out: Piece[] = [];
  // The whole file without its first level-1 heading: the page has its own h1.
  const first = rows.findIndex((r) => r.level === 1);
  const whole = rows.filter((_, i) => i !== first).map((r) => r.line).join('\n').trim();
  out.push({ id: pieceId(file), kind: 'file', heading: first >= 0 ? rows[first].title : file, body: whole });
  let h2 = '';
  let h2Lines: string[] = [];
  let h3 = '';
  let h3Lines: string[] = [];
  const closeH3 = () => { if (h3) out.push({ id: pieceId(file, h2, h3), kind: 'h3', heading: h3, body: h3Lines.join('\n').trim() }); h3 = ''; h3Lines = []; };
  const closeH2 = () => { closeH3(); if (h2) out.push({ id: pieceId(file, h2), kind: 'h2', heading: h2, body: h2Lines.join('\n').trim() }); h2 = ''; h2Lines = []; };
  for (const r of rows) {
    if (r.level === 2) { closeH2(); h2 = r.title; continue; }
    if (r.level === 3 && h2) { closeH3(); h3 = r.title; h2Lines.push(r.line); continue; }
    if (r.level === 1) continue;
    if (h2) h2Lines.push(r.line);
    if (h3) h3Lines.push(r.line);
  }
  closeH2();
  return out;
}

const posix = (path: string): string => {
  const parts: string[] = [];
  for (const p of path.split('/')) {
    if (p === '..') parts.pop(); else if (p !== '.' && p !== '') parts.push(p);
  }
  return parts.join('/');
};

/**
 * Makes a piece of a plugin file readable outside the repository: a relative link becomes a link to the
 * file on GitHub at `ref`, a link to a heading of the same file loses its link, images are dropped.
 * A file that the site shows as a page of its own (`own`: the file and the address of its page) is linked there.
 */
export function rewriteLinks(md: string, file: string, ref: string, own: Readonly<Record<string, string>> = {}): string {
  const dir = file.includes('/') ? file.slice(0, file.lastIndexOf('/')) : '';
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\(#[^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (whole, text: string, url: string) => {
      if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) return whole;
      const [path, fragment] = url.split('#');
      const to = posix(dir ? `${dir}/${path}` : path);
      return `[${text}](${own[to] ?? `${GITHUB}/blob/${ref}/${to}`}${fragment ? `#${fragment}` : ''})`;
    });
}

/** Rendered headings of several pieces share one page: a prefix keeps their ids apart. */
export function prefixIds(html: string, prefix: string): string {
  return html.replace(/(<h[1-6][^>]*?\sid=")([^"]*)"/g, `$1${prefix}-$2"`);
}
