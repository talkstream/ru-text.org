// Russian words inside an English text. A screen reader changes its voice only where the page says so (WCAG 3.1.2), so every run of Russian on an
// English page stands in an element with lang="ru"; scripts/check-en.mjs looks for one that does not.
const RUN = /((?:[«„])?[А-Яа-яЁё](?:[А-Яа-яЁё0-9\s\u00A0\u202F«»„…,.:;!?%№—–-]|ru-(?:text|check|score))*)/;
/** The marks and spaces after the last Russian word belong to the English sentence, unless they close a Russian one. */
const TAIL = /[\s\u00A0,.:;—–-]+$/;

/** An English text cut at its Russian runs: the odd items are Russian. */
export function ruParts(s: string): string[] {
  const out: string[] = [];
  s.split(RUN).forEach((part, i) => {
    if (i % 2 === 0) { out.push((out.length % 2 ? out.pop() : '') + part); return; }
    const tail = TAIL.exec(part)?.[0] ?? '';
    out.push(part.slice(0, part.length - tail.length), tail);
  });
  return out;
}

const CYRILLIC = /[А-Яа-яЁё]/;
/** The same for HTML made from a file of the plugin: its words stay as they are, a Russian run gets its language. */
export function markRussian(html: string): string {
  return html.split(/(<[^>]*>)/).map((t) => (t.startsWith('<') || !CYRILLIC.test(t) ? t : ruParts(t).map((p, i) => (i % 2 && p ? `<span lang="ru">${p}</span>` : p)).join(''))).join('');
}
