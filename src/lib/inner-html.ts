// The HTML of a plugin Markdown file, adjusted for the inner pages (support, security, privacy, terms). No Astro imports here,
// so the unit tests load this file as it is.
// 1. «ru-text» is wrapped in <span class="nw">, as the pages written by hand do: the name has a hyphen and never breaks on it.
// 2. A table becomes the page's own card table (.tbl--stack): on a phone a row is a card, so an address of mail has the whole width. The first
//    cell is the name of its row, as in the tables written by hand; with three columns and more the rest carry their column head in data-label,
//    with two the name says enough.
// 3. A link follows the law of the site: another site opens in a new tab; a link that is all its cell says stands alone on its line, with ↗ after
//    it and no line under it; among other words it has the thin line and no arrow, which would break the phrase. An address of mail has the line.
import { iconHtml } from './icons.ts';
import { OUTSIDE_HTML, isOutside } from './links.ts';

const NAME = /(?<![\wА-Яа-яЁё-])ru-text(?![\wА-Яа-яЁё])/g;
const VOID = new Set(['br', 'hr', 'img', 'wbr', 'input', 'meta', 'link']);
const textOnly = (html: string): string => html.replace(/<[^>]*>/g, '').trim();

export function adjustInnerHtml(html: string): string {
  // A comment is one token; a tag ends at a «>» outside quotes, so a «>» inside an attribute stays in the tag.
  const tokens = html.split(/(<!--[\s\S]*?-->|<(?:[^>"']|"[^"]*"|'[^']*')*>)/);
  const open: { name: string; skip: boolean }[] = [];
  const heads: string[] = [];
  let inHead = false;
  let headText = '';
  let cell = 0;
  /** The cell being read is one link and nothing else. */
  let alone = false;
  let arrow = false;
  const out: string[] = [];
  const oneLink = (from: number): boolean => {
    const end = tokens.findIndex((t, i) => i > from && /^<\/td/i.test(t));
    const inner = tokens.slice(from + 1, end).filter((t) => t.trim());
    return /^<a\b/i.test(inner[0] ?? '') && /^<\/a/i.test(inner.at(-1) ?? '') && inner.filter((t) => /^<a\b/i.test(t)).length === 1;
  };
  for (const [i, t] of tokens.entries()) {
    if (!t.startsWith('<')) {
      const skip = open.some((o) => o.skip);
      if (inHead) headText += t;
      out.push(skip ? t : t.replace(NAME, '<span class="nw">$&</span>'));
      continue;
    }
    const m = /^<(\/?)([a-zA-Z][\w-]*)/.exec(t);
    if (!m) { out.push(t); continue; }
    const [, closing, name] = m;
    if (closing) {
      if (name === 'a' && arrow) { out.push(iconHtml('out')); arrow = false; }
      while (open.length && open.pop()?.name !== name) { /* close the elements that were left open */ }
      if (name === 'thead') inHead = false;
      if (name === 'th' && inHead) heads.push(textOnly(headText));
      out.push(name === 'td' && cell === 1 ? '</th>' : t);
      if (name === 'td') alone = false;
      continue;
    }
    let tag = t;
    if (name === 'table') { heads.length = 0; tag = t.replace(/^<table\b/, '<table class="tbl tbl--stack tbl--phrases"'); }
    if (name === 'thead') inHead = true;
    if (name === 'th') { if (inHead) headText = ''; tag = t.replace(/^<th\b/, '<th scope="col"'); }
    if (name === 'tr') cell = 0;
    if (name === 'td') {
      const label = heads.length > 2 && heads[cell];
      cell += 1;
      alone = cell > 1 && oneLink(i);
      if (cell === 1) tag = t.replace(/^<td\b/, '<th scope="row"');
      else if (label) tag = t.replace(/^<td\b/, `<td data-label="${label.replace(/"/g, '&quot;')}"`);
    }
    if (name === 'a' && isOutside(/\shref="([^"]*)"/.exec(t)?.[1] ?? '')) {
      arrow = alone;
      tag = t.replace(/^<a\b/, `<a${arrow ? ' class="go nw"' : ''}${OUTSIDE_HTML}`);
    }
    if (!VOID.has(name) && !t.endsWith('/>')) open.push({ name, skip: name === 'pre' || /class="[^"]*\bnw\b/.test(t) });
    out.push(tag);
  }
  return out.join('');
}
