// What the public roadmap must not say, in either language: money, promises with dates, superlatives, hints of a partnership,
// the inner words of a plan. A detector with one fixed input, the roadmap page; it corrects nothing.
// This repository is public, so the list here holds shapes only. The names of companies and the inner matters live in the
// untracked file .private-denylist.roadmap (one `pattern<TAB>red sample` per line): a list that spells out what it protects
// would publish it. Where the file is absent (CI), only the shapes below are checked, and the test says so.
export interface Rule { label: string; re: RegExp; red: string }
const rule = (label: string, re: RegExp, red: string): Rule => ({ label, re, red });

export const RULES: readonly Rule[] = [
  rule('money: a sign', /[₽$€£]|рубл/i, 'от $5'),
  rule('money: price, ru', /(?<!\p{L})цен[аыуеой]*(?!\p{L})|стоимост|(?<!\p{L})стоит(?!\p{L})/iu, 'цена'),
  rule('money: income, ru', /выруч|расход|бюджет|доход|прибыл/i, 'выручка'),
  rule('money: payment, ru', /плат|тариф|подписк|прода[жвмтё]|выкуп|купи|покупат|лицензир/i, 'бесплатный'),
  rule('money, en', /\bpric|\bcosts?\b|revenue|budget|\bprofit|\bpaid\b|\bpay(s|ing|ments?)?\b|\bfree\b|subscri|\bsell|\bsales?\b|\bbuy|purchas/i, 'free of charge'),
  rule('partnership, ru', /партн[её]р|инвест|переговор/i, 'наш партнёр'),
  rule('partnership, en', /partner|invest|negotiat/i, 'our partner'),
  rule('inner words, ru', /(?<!\p{L})этап|(?<!\p{L})шаг|гейт|бэклог|(?<!\p{L})риск|дефект|сломан|(?<!\p{L})слаб|впритык|жд[её]т|жд[её]м/iu, 'этап 4'),
  rule('inner words, en', /\bstages?\b|\bsteps?\b|backlog|\brisk|defect|\bbroken\b|\bweak|\bwaiting\b/i, 'step 4'),
  rule('a date, ru', /январ|феврал|(?<!\p{L})март|апрел|(?<!\p{L})ма[йя](?!\p{L})|июн|июл|август|сентябр|октябр|ноябр|декабр|квартал|недел|скоро|вот-вот/iu, 'в январе'),
  rule('a date, en', /\b(january|february|april|june|july|august|september|october|november|december)\b|\b(March|May) \d|\bquarter|\bweeks?\b|\bsoon\b/i, 'in January'),
  rule('a year', /\b20\d\d\b/, '2027'),
  rule('a promise, ru', /гарант|одобр|обязательно появ/i, 'гарантируем'),
  rule('a promise, en', /guarant|approv/i, 'guaranteed'),
  rule('a superlative, ru', /(?<!\p{L})перв(ый|ая|ое|ые)(?!\p{L})|лучш|единственн|миров|уникальн|лидер/iu, 'мировой уровень'),
  rule('a superlative, en', /\bbest\b|\bfirst\b|\bunique|world[- ]class|\bleading\b|\bleader|\bthe only\b|unrivalled|\bpioneer/i, 'world-class'),
];

/** The lines of .private-denylist.roadmap; a broken line throws, because a silent one would guard nothing. */
export function privateRules(text: string): Rule[] {
  return text.split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l, i) => {
    const [pattern, red] = l.split('\t');
    if (!pattern || !red) throw new Error(`.private-denylist.roadmap: entry ${i + 1} is not «pattern<TAB>red sample»`);
    return rule(`private entry ${i + 1}`, new RegExp(pattern, 'iu'), red);
  });
}

export interface GuardInput {
  /** The text of the page: what is visible, the title and the description. */
  text: string;
  /** The one sentence about names and partnership: it must be there exactly once, and only there may the word stand. */
  disclaimer: string;
  /** Dates of measurements as the page writes them: the only dates it may carry. */
  dates: readonly string[];
  rules?: readonly Rule[];
}
const flat = (s: string): string => s.replace(/\u00A0/g, ' ').replace(/\u2011/g, '-').replace(/\s+/g, ' ');

/** What is wrong with the text, one line per hit; an empty list is a clean page. */
export function guard({ text, disclaimer, dates, rules = RULES }: GuardInput): string[] {
  let seen = flat(text);
  const out: string[] = [];
  const times = seen.split(flat(disclaimer)).length - 1;
  if (times !== 1) out.push(`the sentence about names and partnership stands ${times} times, not once`);
  seen = seen.replaceAll(flat(disclaimer), ' ');
  for (const d of dates) seen = seen.replaceAll(flat(d), ' ');
  for (const { label, re } of rules) {
    for (const m of seen.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`))) {
      out.push(`${label}: «${m[0]}» in «${seen.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30).trim()}»`);
    }
  }
  return out;
}
