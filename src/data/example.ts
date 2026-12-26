// The paragraph of the home page: six marked places, the edit and the reason of each, and the address of its rule. The text is made up for the page;
// the page calls it an example. On 25.12.2026 the 3.0 skill (Claude Sonnet 5.6, one run, a longer draft of the paragraph) marked the same six
// places and left the last sentence alone. Checked by src/lib/example.ts at the build and in tests/example.test.mjs, where the text is frozen.
import type { Example } from '../lib/example.ts';

const REF = 'skills/ru-text/references';

export const EXAMPLE: Example = {
  before: 'Важно понимать, что доставка из нашей пекарни - это не просто курьер, а два часа от заказа до двери. Осуществляем доставку каждый день, в дождь добавьте 10-15 минут. По пятницам печём хлеб "Тёплый". Звоните: что горячее, то и посоветуем.',
  spots: [
    {
      mark: 'Важно понимать, что доставка', to: 'Доставка', rule: 'AD-9', name: 'пустое вступление', at: 'ad-9',
      why: 'Вступление ничего не\u00A0сообщает. Без него фраза сразу начинается с\u00A0дела.',
      ref: { file: `${REF}/addenda-voice.md`, quote: 'Rewrite by deleting the flourish and promoting the first substantive sentence to the lead' },
    },
    {
      mark: 'пекарни - это', to: 'пекарни\u00A0— это', rule: 'R15', name: 'дефис вместо тире', at: 'r13',
      why: 'Между пробелами ставят тире, а\u00A0дефис\u00A0— только внутри слова.',
      ref: { file: `${REF}/typography.md`, quote: 'Дефис с пробелами вместо тире -- ошибка.' },
    },
    {
      mark: 'не просто курьер, а два часа', to: 'два часа', rule: 'AD-6', name: 'ложное противопоставление', at: 'ad-6',
      why: 'Про курьера никто не\u00A0спорил. Остаётся то, что важно покупателю.',
      ref: { file: `${REF}/addenda-constructions.md`, quote: 'Rewrite a flagged pair as a direct positive statement: keep Y, drop the phantom X.' },
    },
    {
      mark: 'Осуществляем доставку', to: 'Доставляем', name: 'канцелярит', at: 'info-style',
      why: 'Действие спряталось в\u00A0существительное. Глагол говорит то\u00A0же одним словом.',
      ref: { file: `${REF}/editorial-grammar.md`, quote: 'осуществить доставку|доставить' },
    },
    {
      mark: '10-15', to: '10–15', rule: 'R21', name: 'диапазон', at: 'r21',
      why: 'В\u00A0диапазоне чисел ставят короткое тире без пробелов.',
      ref: { file: `${REF}/typography.md`, quote: 'Короткое тире для числовых/временных диапазонов, без пробелов.' },
    },
    {
      mark: '"Тёплый"', to: '«Тёплый»', rule: 'R1', name: 'кавычки', at: 'r1',
      why: 'Основные кавычки в\u00A0русском тексте\u00A0— ёлочки.',
      ref: { file: `${REF}/typography.md`, quote: 'Основные кавычки в русском тексте' },
    },
  ],
  after: 'Доставка из\u00A0нашей пекарни\u00A0— это два часа от\u00A0заказа до\u00A0двери. Доставляем каждый день, в\u00A0дождь добавьте 10–15\u00A0минут. По\u00A0пятницам печём хлеб «Тёплый». Звоните: что горячее, то\u00A0и\u00A0посоветуем.',
};
