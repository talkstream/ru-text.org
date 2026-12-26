// Two of the six pairs «Было — стало» of /rules/; the other four are in rule-pairs.ts, and typography has a table (typography.ts). «Было» is quoted from the plugin's golden set or a corpus
// example; «Стало» is the same sentence edited by the quoted corpus lines, with no word or fact of its own.
// Checked by src/lib/pairs.ts (build and tests); the text is frozen by a hash in tests/pairs.test.mjs —
// a change of any pair is a new review, not a quiet edit.
import type { Pair } from '../lib/pairs.ts';

export const PAIRS: readonly Pair[] = [
  {
    id: 'mashinnyj-tekst',
    area: 'Признаки ИИ-текста',
    source: { file: 'tools/golden/08-neuroslop-antithesis-openers/text.md', label: 'набор проверок навыка, случай 08' },
    before: 'Важно понимать, что дело не в скорости, а в предсказуемости.',
    marks: ['Важно понимать, что', 'не в скорости, а'],
    rule: 'Вступление ничего не\u00a0сообщает, поэтому первой идёт суть. О\u00a0скорости никто не\u00a0спорил, и\u00a0отвергать её незачем.',
    refs: [
      { file: 'skills/ru-text/references/addenda-voice.md', quote: 'Rewrite by deleting the flourish and promoting the first substantive sentence to the lead' },
      { file: 'skills/ru-text/references/addenda-constructions.md', quote: 'Rewrite a flagged pair as a direct positive statement: keep Y, drop the phantom X.' },
      { file: 'skills/ru-text/references/addenda-constructions.md', quote: '**no antecedent** — X was not voiced in the preceding 1–2 paragraphs' },
    ],
    after: 'Дело в\u00a0предсказуемости.',
  },
  {
    id: 'kantselyarit',
    area: 'Канцелярит и\u00a0информационный стиль',
    source: { file: 'tools/golden/02-bureaucratic-memo/text.md', label: 'набор проверок навыка, случай 02' },
    before: 'Ответственными лицами осуществляется контроль за надлежащим исполнением поручений.',
    marks: ['осуществляется контроль', 'надлежащим'],
    rule: '«Осуществлять контроль» значит «контролировать». Исполнители названы, и\u00a0действовать должны они: «лица контролируют». «Надлежащий» ничего не\u00a0добавляет.',
    refs: [
      { file: 'skills/ru-text/references/editorial-grammar.md', quote: 'осуществлять контроль|контролировать' },
      { file: 'skills/ru-text/references/editorial-grammar.md', quote: 'Active voice by default: passive only when agent is unknown or irrelevant' },
      { file: 'skills/ru-text/references/info-style.md', quote: 'Слова, удаляемые без потери смысла.' },
      { file: 'skills/ru-text/references/info-style.md', quote: 'надлежащий|нужный, правильный' },
    ],
    after: 'Ответственные лица контролируют исполнение поручений.',
  },
];
