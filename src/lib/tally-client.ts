// The rules of the counter that go into the page (src/components/Tally.astro). Every word here is a word of src/data/tally.json: tests/tally.test.mjs
// holds the two together, so that the page does not carry the contract itself.
export type Fields = Readonly<Record<string, string>>;
export type Count = readonly [event: string, fields?: Fields];

/** Whoever works on the site sets this key in his browser, and his visits are not counted. */
export const OWN = 'ru-text-own';

/** `source`: the site that has sent the visitor, by its address; nothing but this word leaves the page. */
export function sourceOf(referrer: string): string {
  if (!referrer) return 'direct';
  const host = `.${new URL(referrer).hostname}.`.replace('.ya.ru.', '.yandex.').replace('.t.me.', '.telegram.').replace('.chat.openai.', '.chatgpt.');
  return /\.(google|yandex|bing|github|chatgpt|claude|telegram|habr)\./.exec(host)?.[1] ?? 'other';
}

/** A link that leads away is counted by the beginning of its address; a link to anything else is not. */
export const LEAVING: readonly (readonly [start: string, ...count: Count])[] = [
  ['mailto:', 'contact', { how: 'mail' }],
  ['https://t.me/', 'contact', { how: 'telegram' }],
  ['https://chatgpt.com/plugins/', 'card', { way: 'chatgpt' }],
  // Two beginnings and not one: the link of «Отключить» on /connect/ is no connection.
  ['https://claude.ai/customize/plugins', 'card', { way: 'claude' }],
  ['https://claude.ai/customize/connectors?modal=', 'card', { way: 'claude' }],
  ['https://github.com/talkstream/ru-text/releases/latest', 'release'],
];

/** `reason`: the lines of help under the steps (Start.astro) and the words they are counted by. «Карточка не открылась или нет «+»» is `no-card`; the
 *  answer «Нет» to the question of step 3 is `mismatch`. `no-menu`, `old-program` and `other` wait for lines of their own: the site has none today. */
export type Reason = 'no-card' | 'mismatch';

/** What a press is counted as. `way` is the one the reader has pressed, or the one the press belongs to. */
export function countOf(at: { tile?: string; answer?: string; fails?: string; href?: string }, way: string): Count | undefined {
  if (at.tile) return ['choose', { way: at.tile }];
  if (at.answer === 'yes') return ['works', { way }];
  const reason = at.answer ? 'mismatch' : at.fails;
  if (reason) return ['fails', { way, reason }];
  const out = LEAVING.find(([start]) => at.href?.startsWith(start));
  return out && [out[1], out[2]];
}
