import type { INSTALL_ANCHORS, RULES_ANCHORS } from './anchors';

// Texts that stand on several pages, or on a page and in the README of the plugin. scripts/check-copy.mjs looks for each on the built page
// that carries it and in the README, so none can drift apart in silence.
export const PHRASE =
  'Установи навык https://github.com/talkstream/ru-text глобально и вызывай его, когда работа идёт над качеством русского текста: вычитка, типографика, очистка от нейрослопа, редактура, UX-тексты, деловая переписка — или по прямому упоминанию ru-text.';
export const LINE = 'Русский текст пиши с навыком ru-text';

type Install = (typeof INSTALL_ANCHORS)[number];
export const PLATFORM_LABELS: Record<Install, string> = {
  'claude-code': 'Claude Code',
  'claude-ai': 'claude.ai и\u00A0приложение Claude',
  chatgpt: 'ChatGPT и\u00A0Codex',
  cursor: 'Cursor',
  copilot: 'GitHub Copilot',
  gemini: 'Gemini CLI',
  antigravity: 'Google Antigravity',
  windsurf: 'Windsurf (Devin Desktop)',
  continue: 'Continue.dev',
  cline: 'Cline',
  junie: 'JetBrains Junie',
  openclaw: 'OpenClaw',
  notion: 'Notion',
};

type Rules = (typeof RULES_ANCHORS)[number];
// The areas of the rules in the order of /rules/.
export const AREAS: readonly (readonly [Rules, string, string])[] = [
  ['typography', 'Типографика', 'Кавычки, тире, неразрывные пробелы, разрядка чисел, сокращения.'],
  ['info-style', 'Канцелярит и\u00A0информационный стиль', 'Каталог из 92 стоп-слов, структура текста, факты вместо оценок.'],
  ['machine', 'Признаки ИИ-текста', '17 признаков, и\u00A0у\u00A0каждого оговорка, где приём законен.'],
  ['grammar', 'Грамматика и\u00A0стиль', 'Согласование, плеоназмы, управление, деепричастия, омофоны.'],
  ['ux', 'UX-тексты', 'Кнопки, ошибки, пустые состояния, формы, уведомления, диалоги подтверждения.'],
  ['business', 'Деловая переписка', 'Письма, мессенджеры, тон, заметки к\u00A0встречам.'],
  ['punctuation', 'Пунктуация', 'Сложные предложения, запятые-ловушки, вводные слова.'],
];
