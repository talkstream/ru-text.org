// What /b2b/ says about price, the publisher and the author, in one place. `approved: false` waits for the author's word: the page
// shows the value with the mark «на утверждение», and a release build stops (src/lib/pending.ts). `value: null` is not known yet:
// the page keeps an empty place for it. To approve a line, set its value and `approved: true`; nothing else changes.
import type { Pending } from '../lib/pending.ts';

export interface Fact { what: string; value: string | null; approved: boolean }

export const COMPANY = {
  // The three services with their terms, and what the contract says of an end of the project: approved on 25.12.2026.
  consult: { what: 'цена консультации', value: '10\u202F000\u00A0₽', approved: true },
  setup: { what: 'цена настройки', value: '60\u202F000\u00A0₽', approved: true },
  training: { what: 'цена обучения', value: '30\u202F000\u00A0₽', approved: true },
  licence: { what: 'цена годовой лицензии на движок', value: 'от\u00A0120\u202F000\u00A0₽', approved: true },
  pilot: { what: 'цена пробного проекта', value: 'от\u00A030\u202F000\u00A0₽', approved: true },
  nda: { what: 'обещание подписать NDA до присылки текстов', value: 'Соглашение о\u00A0неразглашении (NDA) подпишу до\u00A0того, как вы пришлёте тексты.', approved: true },
  inn: { what: 'ИНН', value: '667115871065', approved: true },
  ogrnip: { what: 'ОГРНИП', value: '321665800125595', approved: true },
  // The date is the first release in CHANGELOG.md (1.0.0, 2026-03-29); tests/company.test.mjs compares them.
  // The author's own words (25.12.2026).
  author: { what: 'строка фактов об авторе', value: 'Учу ИИ писать по-русски без\u00A0синтетического акцента. Начинал с\u00A0увлечения: когда вышла Windows\u00A0XP, переводил на\u00A0русский программы, потом темы оформления для своих форумов. В\u00A0цифровых проектах с\u00A02003\u00A0года, сейчас строю многослойные и\u00A0быстрые процессы локализации. В\u00A0ru-text у\u00A0каждой правки есть правило, опирающееся на\u00A0опыт лучших редакторов и\u00A0авторов на\u00A0русском языке.', approved: true },
} as const satisfies Record<string, Fact>;

/** The term of the setup in days, for the words of /b2b/ and for its calendar: working days till all is ready, then days of answers to questions. */
export const SETUP_DAYS = { work: 10, answers: 30 } as const;

export function companyPending(facts: Record<string, Fact> = COMPANY): Pending[] {
  const out: Pending[] = [];
  for (const [id, f] of Object.entries(facts)) {
    if (f.approved && !f.value) throw new Error(`company.ts: ${id} is approved without a value`);
    if (!f.approved) out.push({ id, what: f.what, waits: f.value ? 'слово автора' : 'значение от автора' });
  }
  return out;
}

/** What the skill was tried on, as the page tells it to a technical director. */
export const TRIED = { model: 'Claude Sonnet 5.6', version: '3.0.0', cases: 35, on: '2026-12-26' } as const;
/** The day this was still true: no measurement for YandexGPT and GigaChat (the names stand in the genitive case). Step 5.5 of the plan replaces it with the result. */
export const NOT_TRIED = { models: 'YandexGPT и\u00A0ГигаЧата', on: '2026-12-26' } as const;

/** One finding of a recorded answer of the full check (TRIED, case 11 of the open set), word for word, its own column «Правило» included: the rule
 * is named by its number, its name and the reason. The no-break spaces are set here by hand, «Было» keeps its spaces as they were. */
export const FINDING = {
  file: 'tools/golden/11-neuroslop-dashes-explain-rebut/text.md',
  before: 'Скорость — не главное. Главное — стабильность',
  after: 'Главное\u00A0— стабильность',
  rule: 'AD-6',
  why: 'AD-6: ложная антитеза, о\u00A0скорости до\u00A0этого никто не\u00A0говорил',
  ref: { file: 'skills/ru-text/references/addenda-constructions.md', quote: 'ложная антитеза' },
} as const;
