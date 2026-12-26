// The guard of /russia/. Two things stop a build: a line about access whose page was opened more than 30 days ago, and words that name a way
// around a block. Advertising such means is fined in Russia, and a page may be closed for merely describing them, so the site never names one.
// The detector reads this repository's own pages and corrects nothing. A text about the platforms' rules is not touched by it: «аккаунт могут
// заблокировать» passes.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const MAX_AGE_DAYS = 30;
const DAY = 86_400_000;

export interface Dated { name: string; on: string; pages: readonly { url: string }[] }

/** What is wrong with the days and the links of the rows; `today` is a moment, the day of the build. */
export function rowProblems(rows: readonly Dated[], today: Date = new Date()): string[] {
  const out: string[] = [];
  const now = Date.parse(today.toISOString().slice(0, 10));
  if (rows.length === 0) out.push('there are no rows');
  for (const { name, on, pages } of rows) {
    const at = /^\d{4}-\d{2}-\d{2}$/.test(on) ? Date.parse(on) : NaN;
    const age = (now - at) / DAY;
    if (Number.isNaN(at) || new Date(at).toISOString().slice(0, 10) !== on) out.push(`${name}: «${on}» is not a date`);
    // One day ahead is the clock of another time zone, not a mistake.
    else if (age < -1) out.push(`${name}: the day ${on} is ahead of today`);
    else if (age > MAX_AGE_DAYS) out.push(`${name}: the page was opened ${age} days ago (limit ${MAX_AGE_DAYS}): open it again, then change the line and the day in src/data/russia.ts`);
    if (pages.length === 0 || pages.some((p) => !p.url.startsWith('https://'))) out.push(`${name}: no official page`);
  }
  return out;
}

export interface Rule { label: string; re: RegExp; red: readonly string[] }
/** Forbidden on every page of the site. */
export const ANYWHERE: readonly Rule[] = [
  { label: 'VPN', re: /vpn|впн|частн\p{L}* (виртуальн\p{L}* )?сет/iu, red: ['включите VPN', 'через ВПН', 'OpenVPN', 'виртуальная частная сеть'] },
  { label: 'proxy', re: /прокси|(?<![a-z])prox(y|ies)(?![a-z])/iu, red: ['через прокси', 'use a proxy', 'proxies'] },
  { label: 'a tool by name', re: /(?<!\p{L})(tor|тор)([ -]?(browser|браузер))(?!\p{L})|wireguard|shadowsocks|psiphon|amnezia|(?<!\p{L})v2ray|(?<!\p{L})xray(?!\p{L})|goodbyedpi/iu, red: ['Tor Browser', 'тор-браузер', 'WireGuard', 'Shadowsocks', 'Psiphon', 'Amnezia', 'v2ray', 'Xray', 'GoodbyeDPI'] },
  { label: 'around a block', re: /(обход|обойти|обойд)\p{L}*[^.!?]{0,40}(блокир|огранич|запрет|санкци)|(bypass|circumvent|get around)[^.!?]{0,40}(block|restrict|ban|sanction)/iu, red: ['обход блокировок', 'как обойти региональные ограничения', 'обойдите запрет', 'bypass the block', 'circumvent regional restrictions'] },
];
/** Forbidden on /russia/ on top of that: a softer hint is a hint there. */
export const ON_RUSSIA: readonly Rule[] = [
  { label: 'around', re: /(?<!\p{L})(обход|обойти|обойд)\p{L}*/iu, red: ['есть обходной путь', 'это можно обойти'] },
  { label: 'a mirror', re: /зеркал/iu, red: ['откройте зеркало'] },
  { label: 'someone in between', re: /посредник|перекупщик|перепрода|через (друз|знаком|родствен)|(чуж|готов)\p{L}* аккаунт|(купить|арендовать|аренд\p{L}*) аккаунт/iu, red: ['оплатить через посредника', 'у перекупщика', 'перепродажа', 'через друзей', 'чужой аккаунт', 'купить аккаунт'] },
  { label: 'a card', re: /(чуж|зарубежн|иностранн|виртуальн)\p{L}* (банковск\p{L}* )?карт|карт\p{L}* (друг|иностранн|зарубежн)/iu, red: ['чужой картой', 'зарубежная карта', 'виртуальной картой', 'карта другой страны'] },
  { label: 'another place', re: /(смен|друг|чуж|поменя|подмен)\p{L}* (стран|регион|адрес|локаци|геолокаци)|(?<!\p{L})ip(?!\p{L})|айпи|(?<!\p{L})dns(?!\p{L})/iu, red: ['смените страну', 'укажите другой регион', 'подменить геолокацию', 'иностранный IP', 'айпи', 'поменяйте DNS'] },
  { label: 'a number', re: /(чуж|зарубежн|иностранн|виртуальн)\p{L}* (номер|сим)/iu, red: ['виртуальный номер', 'зарубежная сим-карта'] },
  { label: 'how to get in', re: /как (получить|открыть|вернуть|сохранить) доступ|как (зайти|войти|попасть|зарегистрироваться|оплатить|платить)/iu, red: ['как получить доступ', 'как зайти из России', 'как оплатить подписку'] },
];

const plain = (s: string): string => s.replace(/&nbsp;|&#160;|&#xa0;|[\u00A0\u202F]/gi, ' ').replace(/&shy;|[\u00AD\u200B-\u200D\u2060]/gi, '').replace(/[\u2010\u2011]/g, '-').replace(/ё/g, 'е').replace(/Ё/g, 'Е').replace(/\s+/g, ' ');

/** Everything a page says: its text, and what its attributes say (links, titles, descriptions). The policy tag is left out: its hashes are noise. */
export function said(html: string): string {
  const src = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<meta[^>]*http-equiv[^>]*>/gi, ' ');
  const attrs = [...src.matchAll(/\s(?:href|title|alt|content|aria-label|placeholder|value)="([^"]*)"/gi)].map((m) => m[1]).join(' \n');
  // An inline tag does not part a word: «V<b>PN</b>» is read as one.
  const text = src.replace(/<!--[\s\S]*?-->/g, '').replace(/<\/?(span|b|i|em|strong|a|code|wbr|mark|small)\b[^>]*>/gi, '').replace(/<[^>]+>/g, ' ');
  return plain(`${text} \n ${attrs}`);
}

export function bypassHits(text: string, rules: readonly Rule[]): string[] {
  const t = plain(text);
  return rules.flatMap(({ label, re }) => {
    const m = re.exec(t);
    return m ? [`${label}: «${t.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30).trim()}»`] : [];
  });
}

/** Every page and text file of a built site; /russia/ in either language is held to both lists. */
export function siteProblems(dist: string): string[] {
  const files = (readdirSync(dist, { recursive: true }) as string[]).filter((f) => /\.(html|txt)$/.test(f)).sort();
  const strict = files.filter((f) => /(^|[\\/])russia[\\/]index\.html$/.test(f));
  const out = strict.length ? [] : ['/russia/ is not built'];
  for (const f of files) {
    const raw = readFileSync(join(dist, f), 'utf8');
    const text = f.endsWith('.html') ? said(raw) : raw;
    out.push(...bypassHits(text, strict.includes(f) ? [...ANYWHERE, ...ON_RUSSIA] : ANYWHERE).map((h) => `${f}: ${h}`));
  }
  return out;
}
