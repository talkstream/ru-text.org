// The pair «Было — стало» of six of the seven areas of /rules/; typography has a table instead (typography.ts). Two are in src/data/pairs.ts, four
// are here, under the same check (src/lib/pairs.ts) and frozen by a hash in tests/rule-pairs.test.mjs.
import type { Pair } from '../lib/pairs.ts';
import { PAIRS } from './pairs.ts';

const REF = 'skills/ru-text/references';

export const OWN_PAIRS: Readonly<Record<'grammar' | 'ux' | 'business' | 'punctuation', Pair>> = {
  grammar: {
    id: 'soglasno',
    area: 'Грамматика и\u00A0стиль',
    source: { file: 'tools/golden/20-grammar-government/text.md', label: 'набор проверок навыка, случай 20' },
    before: 'Согласно приказа от 12 марта работы приостановлены.',
    marks: ['Согласно приказа'],
    rule: '«Согласно» требует дательного падежа: согласно чему?',
    refs: [{ file: `${REF}/editorial-grammar.md`, quote: 'согласно приказа|согласно приказу|«согласно» takes the dative' }],
    after: 'Согласно приказу от 12\u00A0марта работы приостановлены.',
  },
  ux: {
    id: 'nevernyj-parol',
    area: 'UX-тексты',
    source: { file: `${REF}/ux-writing.md`, label: 'пример из справочника UX-текстов' },
    before: 'Неверный пароль',
    marks: ['Неверный пароль'],
    rule: 'Сообщение об ошибке говорит, что случилось и\u00A0что делать дальше. Здесь не\u00A0хватало второго.',
    refs: [
      { file: `${REF}/ux-writing.md`, quote: 'Структура: 1) что произошло, 2) почему (если полезно), 3) что делать.' },
      { file: `${REF}/ux-writing.md`, quote: '| Неверный пароль|Неверный пароль. Сбросьте по ссылке|предлагает выход |' },
    ],
    after: 'Неверный пароль. Сбросьте по\u00A0ссылке',
  },
  business: {
    id: 'so-svoej-storony',
    area: 'Деловая переписка',
    source: { file: 'tools/golden/05-business-letter/text.md', label: 'набор проверок навыка, случай 05' },
    before: 'Со своей стороны готовы подстроиться под Ваш график.',
    marks: ['Со своей стороны', 'Ваш'],
    rule: '«Со своей стороны» здесь ничего не\u00A0добавляет: хватит слова «готовы». «Вы» с\u00A0прописной\u00A0— для официальных писем, в\u00A0обычном деловом письме\u00A0— со\u00A0строчной.',
    refs: [
      { file: `${REF}/business-writing.md`, quote: 'Со своей стороны готовы (see D.1)|Готов / Готовы / Мы готовы|emphasis' },
      { file: `${REF}/business-writing.md`, quote: 'Capitalized «Вы» = additional formality (official letters, senior officials). Lowercase «вы» = normal business email.' },
    ],
    after: 'Готовы подстроиться под ваш график.',
  },
  punctuation: {
    id: 'skazal-chto',
    area: 'Пунктуация',
    source: { file: 'tools/golden/06-punctuation/text.md', label: 'набор проверок навыка, случай 06' },
    before: 'Он сказал что придёт завтра и принесёт документы которые мы обсуждали.',
    marks: ['сказал что', 'документы которые'],
    rule: 'Придаточное предложение отделяют запятой, здесь\u00A0— перед «что» и\u00A0«которые».',
    refs: [{ file: `${REF}/editorial-punctuation.md`, quote: 'Subordinate clause is separated by comma. Conjunctions: **что, который, где, когда, если, чтобы, потому что, так как** mark the boundary.' }],
    after: 'Он сказал, что придёт завтра и\u00A0принесёт документы, которые мы обсуждали.',
  },
};

const pair = (id: string): Pair => {
  const found = PAIRS.find((p) => p.id === id);
  if (!found) throw new Error(`rule-pairs.ts: pairs.ts has no pair «${id}»`);
  return found;
};

export const RULE_PAIRS = {
  'info-style': pair('kantselyarit'),
  machine: pair('mashinnyj-tekst'),
  ...OWN_PAIRS,
} as const satisfies Record<string, Pair>;
