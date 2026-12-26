// The roadmap page (/roadmap/ and /en/roadmap/): its text in both languages, one structure, so that the two pages cannot drift
// apart in rows, states or numbers (tests/roadmap.test.mjs). The Russian text is the accepted edition of 24.12.2026:
// it is changed only with the author's word. The heading is the name of the page (lib/pages.ts). The numbers that age live in roadmap-facts.json and enter the text as {cases} and {date}.
// `[text](address)` is a link. U+00A0 is written by its escape, as everywhere on the site.
export interface L { ru: string; en: string }
/** The release line the text was written for: when a newer one is out, «will» may already be «is», and the test asks for a reading. */
export const WRITTEN_FOR = '2.12';

/** The stations of the path. A station with a release is reached when that release is out; the first is always reached, the last never. */
export const STATIONS: readonly { label: L; release?: string }[] = [
  { label: { ru: 'Уже работает', en: 'Works today' } },
  { label: { ru: '2.12', en: '2.12' }, release: '2.12' },
  { label: { ru: '3.0', en: '3.0' }, release: '3.0' },
  { label: { ru: '3.1', en: '3.1' }, release: '3.1' },
  { label: { ru: 'Дальше', en: 'Later' } },
];

/** What the reader gets, and the station it starts at. */
export const PATH: readonly { text: L; from: number }[] = [
  { text: { ru: 'Навык вычитки в\u00A0ИИ-инструментах', en: 'Proofreading skill inside AI tools' }, from: 0 },
  { text: { ru: 'Пометка «Не\u00A0проверено» в\u00A0полной проверке', en: 'A “Not verified” label in the full check' }, from: 1 },
  { text: { ru: 'Замеры ru-text с\u00A0датой и\u00A0моделью', en: 'Measurements of ru-text, with the date and the model' }, from: 2 },
  { text: { ru: 'Короткие правила для любого чата', en: 'Short rules for any chat' }, from: 2 },
  { text: { ru: 'Вход по\u00A0кнопке, без ключа', en: 'Sign-in with one button, no key' }, from: 3 },
  { text: { ru: 'Проверка слов по\u00A0нормативным словарям', en: 'Word check against normative dictionaries' }, from: 3 },
  { text: { ru: 'Бот в\u00A0Telegram и\u00A0расширение для браузера', en: 'A Telegram bot and a browser extension' }, from: 4 },
];

export const RELEASES: readonly { from: number; text: L }[] = [
  { from: 0, text: { ru: 'Навык проверяет русский текст внутри вашего ИИ-инструмента: типографику и\u00A0грамматику. Он находит канцелярит и\u00A017 признаков ИИ-текста. Для интерфейсов и\u00A0писем есть отдельные правила. У\u00A0каждой правки названо правило, и\u00A0с\u00A0ним можно спорить.', en: 'The skill checks Russian text inside your AI tool: typography and grammar. It finds officialese, the heavy bureaucratic style that Russian calls “kantselyarit”, and 17 tells of AI-written text. Interfaces and letters have rules of their own. Every edit names its rule, and you can argue with it.' } },
  { from: 1, text: { ru: 'Модель не\u00A0отличает обычный пробел от\u00A0неразрывного. Навык больше не\u00A0гадает и\u00A0собирает спорные места под пометкой «Не\u00A0проверено». Установка в\u00A0Claude Code\u00A0— прямо с\u00A0GitHub.', en: 'A model cannot tell an ordinary space from a non-breaking one. The skill no longer guesses: it gathers the doubtful places under a “Not verified” label. In Claude Code it installs straight from the open repository.' } },
  { from: 2, text: { ru: 'Полная проверка всегда будет включать грамматику и\u00A0пунктуацию. Открытые замеры покажут, как одна и\u00A0та\u00A0же модель правит текст с\u00A0навыком и\u00A0без него. Появятся короткие правила, которые можно вставить в\u00A0любой чат, и\u00A0инструкции для российских ИИ-помощников. Сайт заговорит и\u00A0по-английски.', en: 'The full check will always include grammar and punctuation. Open measurements will show how the same model edits a text with the skill and without it. There will be short rules to paste into any chat and instructions for Russian AI assistants. The whole site will be available in English.' } },
  { from: 3, text: { ru: 'К\u00A0навыку добавится сервер. С\u00A0ним появятся вход по\u00A0кнопке без ключа, точная проверка символов и\u00A0проверка слов по\u00A0нормативным словарям. Попробовать проверку на\u00A0своём абзаце можно будет прямо на\u00A0сайте.', en: 'A server will join the skill. It will bring sign-in with one button and no key, an exact check of characters, and a check of words against normative dictionaries, the reference books that set the standard for Russian. You will be able to try the check on a paragraph of your own right on this site.' } },
  { from: 4, text: { ru: 'Бот в\u00A0Telegram и\u00A0расширение для браузера. Какие правила добавить и\u00A0что исправить, подскажут замеры и\u00A0письма читателей.', en: 'A Telegram bot and a browser extension. Measurements and letters from readers will show which rules to add and what to fix.' } },
];

export const PAIRS: readonly { title: L; now: L; next: L }[] = [
  { title: { ru: 'Подключение', en: 'Setup' },
    now: { ru: 'Навык ставят по\u00A0инструкции: фразой агенту, командой или из\u00A0каталога.', en: 'You install the skill by following the instructions: with a sentence to your agent, with a command or from a catalogue.' },
    next: { ru: 'Можно будет ещё и\u00A0войти по\u00A0кнопке. Навык по-прежнему будет работать и\u00A0без сервера.', en: 'You will also be able to sign in with one button. The skill will still work without the server.' } },
  { title: { ru: 'Точность', en: 'Precision' },
    now: { ru: 'Текст читает модель. Она понимает смысл, но видит не\u00A0каждый символ.', en: 'A model reads the text. It understands the meaning but does not see every character.' },
    next: { ru: 'Сервер увидит каждый символ и\u00A0на\u00A0один и\u00A0тот же текст даст один и\u00A0тот же ответ.', en: 'The server will see every character and give the same answer to the same text.' } },
  { title: { ru: 'Деловой текст', en: 'Business text' },
    now: { ru: 'Письма модель вычитывает по\u00A0правилам деловой переписки.', en: 'The model proofreads letters by the rules of business correspondence.' },
    next: { ru: 'Сервер будет проверять деловой текст, не\u00A0трогая реквизиты, ссылки и\u00A0разметку.', en: 'The server will check business text without touching company and bank details, links or markup.' } },
  { title: { ru: 'Доказательства', en: 'Evidence' },
    now: { ru: 'Открыты правила и\u00A0{cases} размеченных текстов, на\u00A0которых проверяют навык.', en: 'The rules are open, and so are the {cases} annotated texts the skill is tested on.' },
    next: { ru: 'Рядом появятся результаты с\u00A0датой, моделью и\u00A0методом, включая неудачные случаи.', en: 'Results will appear next to them with the date, the model and the method, failed cases included.' } },
];

/** The way of a text. `from` is the station at which the step works; the text itself has none. */
export const FLOW: readonly { title: L; text: L; from?: number }[] = [
  { title: { ru: 'Ваш текст', en: 'Your text' }, text: { ru: 'письмо, статья, описание', en: 'a letter, an article, a description' } },
  { title: { ru: 'Нейросеть с\u00A0правилами ru-text', en: 'AI model with the ru-text rules' }, text: { ru: 'смысл, стиль, грамматика', en: 'meaning, style, grammar' }, from: 0 },
  { title: { ru: 'Сервер ru-text', en: 'ru-text server' }, text: { ru: 'символы, числа, словари', en: 'characters, numbers, dictionaries' }, from: 3 },
  { title: { ru: 'Готовый текст', en: 'Finished text' }, text: { ru: 'правило у\u00A0каждой правки', en: 'a rule named for every edit' } },
];

/** 'none' is «not yet», 'same' is «no change»: neither is a way in, so the cell carries no mark. */
export type Cell = L | 'none' | 'same';
export interface Place { name: L; now: Cell; v30: Cell; v31: Cell }
export const PLACES: readonly { group: L; rows: readonly Place[] }[] = [
  { group: { ru: 'Чаты и\u00A0агенты', en: 'Chats and agents' }, rows: [
    { name: { ru: 'Claude Code', en: 'Claude Code' },
      now: { ru: 'установка прямо с\u00A0GitHub', en: 'plugin from the open repository' },
      v30: 'same',
      v31: { ru: 'вход по\u00A0кнопке', en: 'sign-in with one button' } },
    { name: { ru: 'Claude: чат и\u00A0приложение', en: 'Claude: chat and app' },
      now: { ru: 'установка через «Add marketplace»', en: 'plugin through “Add marketplace”' },
      v30: 'same',
      v31: { ru: 'вход по\u00A0кнопке', en: 'sign-in with one button' } },
    { name: { ru: 'ChatGPT и\u00A0Codex', en: 'ChatGPT and Codex' },
      now: { ru: 'карточка в\u00A0каталоге, все три навыка', en: 'plugin with the skills' },
      v30: 'same',
      v31: { ru: 'вход по\u00A0кнопке в\u00A0Codex, затем в\u00A0ChatGPT', en: 'sign-in with one button in Codex, then in ChatGPT' } },
    { name: { ru: 'Google Antigravity', en: 'Google Antigravity' },
      now: { ru: 'установка одной командой', en: 'plugin with one command' },
      v30: 'same',
      v31: { ru: 'вход по\u00A0кнопке', en: 'sign-in with one button' } },
    { name: { ru: 'Gemini', en: 'Gemini' },
      now: 'none',
      v30: { ru: 'архив с\u00A0навыком', en: 'archive with the skill' },
      v31: { ru: 'подключение к\u00A0серверу: в\u00A0Gemini API\u00A0— по\u00A0ключу, в\u00A0приложении\u00A0— пока только в\u00A0США', en: 'connection to the server: in the Gemini API with a key; in the app, only in the US for now' } },
    { name: { ru: 'Grok', en: 'Grok' },
      now: 'none',
      v30: { ru: 'набор навыков и\u00A0шаблон для Grok Bot', en: 'plugin and a template for Grok Bot' },
      v31: { ru: 'вход по\u00A0кнопке в\u00A0Grok Bot', en: 'sign-in with one button in Grok Bot' } },
  ] },
  { group: { ru: 'Инструменты разработчика', en: 'Developer tools' }, rows: [
    { name: { ru: 'Cursor, GitHub Copilot, Windsurf, Cline, Continue.dev, JetBrains Junie, OpenClaw', en: 'Cursor, GitHub Copilot, Windsurf, Cline, Continue.dev, JetBrains Junie, OpenClaw' },
      now: { ru: 'папка с\u00A0навыком, в\u00A0OpenClaw\u00A0— одна команда', en: 'folder with the skill; one command in OpenClaw' },
      v30: 'same',
      v31: { ru: 'подключение к\u00A0серверу, если есть поддержка MCP', en: 'connection to the server where MCP is supported' } },
  ] },
  { group: { ru: 'Российские помощники', en: 'Russian assistants' }, rows: [
    { name: { ru: '«Алиса»', en: 'Alice, a voice and chat assistant' },
      now: 'none',
      v30: { ru: 'короткие правила для чата или файл с\u00A0навыком', en: 'short rules for the chat or a file with the skill' },
      v31: 'same' },
    { name: { ru: 'ГигаЧат', en: 'GigaChat, a chat assistant' },
      now: 'none',
      v30: { ru: 'короткие правила для чата', en: 'short rules for the chat' },
      v31: 'same' },
    { name: { ru: 'GigaCode, SourceCraft', en: 'GigaCode, SourceCraft: coding assistants' },
      now: 'none',
      v30: { ru: 'папка с\u00A0навыком и\u00A0инструкция', en: 'folder with the skill and instructions' },
      v31: { ru: 'подключение к\u00A0серверу в\u00A0GigaCode', en: 'connection to the server in GigaCode' } },
    { name: { ru: 'Битрикс24', en: 'Bitrix24, a workspace for teams' },
      now: 'none',
      v30: { ru: 'папка с\u00A0навыком и\u00A0правила для команды', en: 'folder with the skill and rules for the team' },
      v31: { ru: 'пробное подключение к\u00A0серверу', en: 'trial connection to the server' } },
  ] },
  { group: { ru: 'Любой чат и\u00A0заметки', en: 'Any chat, and notes' }, rows: [
    { name: { ru: 'DeepSeek и\u00A0другие чаты', en: 'DeepSeek and other chats' },
      now: 'none',
      v30: { ru: 'короткие правила для чата', en: 'short rules for the chat' },
      v31: { ru: 'проверка абзаца на\u00A0сайте ru-text', en: 'paragraph check on the ru-text site' } },
    { name: { ru: 'Notion', en: 'Notion' },
      now: { ru: 'готовая страница с\u00A0правилами', en: 'ready-made page with the rules' },
      v30: 'same',
      v31: 'same' },
  ] },
];

export const WAYS: readonly { from: number; title: L; when: L; who: L; need: L }[] = [
  { from: 0, title: { ru: 'Открытые правила в\u00A0своём помощнике', en: 'Open rules in your own assistant' },
    when: { ru: 'Сейчас. Лицензия MIT.', en: 'Now. MIT licence.' },
    who: { ru: 'Тем, у\u00A0кого уже есть помощник на\u00A0нейросети.', en: 'Anyone who already has an AI assistant.' },
    need: { ru: 'Взять файлы правил с\u00A0GitHub и\u00A0сохранить текст лицензии.', en: 'Take the rule files from the repository and keep the licence text.' } },
  { from: 3, title: { ru: 'Подключение по\u00A0адресу, MCP', en: 'Connection by address, MCP' },
    when: { ru: 'С\u00A0версии 3.1.', en: 'From release 3.1.' },
    who: { ru: 'Командам, чьи ИИ-инструменты подключают внешние серверы.', en: 'Teams whose AI tools connect to external servers.' },
    need: { ru: 'Адрес сервера и\u00A0вход по\u00A0кнопке или ключ.', en: 'The address of the server, and sign-in with one button or a key.' } },
  { from: 3, title: { ru: 'Запрос из\u00A0своей программы, HTTP', en: 'Request from your own program, HTTP' },
    when: { ru: 'С\u00A0версии 3.1.', en: 'From release 3.1.' },
    who: { ru: 'Сайтам, редакционным и\u00A0внутренним системам.', en: 'Websites, editorial and internal systems.' },
    need: { ru: 'Ключ и\u00A0разработчик.', en: 'A key and a developer.' } },
  { from: 4, title: { ru: 'Движок на\u00A0ваших серверах', en: 'Engine on your servers' },
    when: { ru: 'Позже, по\u00A0договору.', en: 'Later, by contract.' },
    who: { ru: 'Компаниям, которые не\u00A0отдают тексты наружу.', en: 'Companies that do not send their texts outside.' },
    need: { ru: 'Ваш сервер. Движок будет работать без нейросети и\u00A0без интернета.', en: 'Your server. The engine will work without an AI model and without the internet.' } },
];

export const USES: readonly { title: L; text: L }[] = [
  { title: { ru: 'Редакция', en: 'Editorial office' }, text: { ru: 'Материал можно будет проверить прямо в\u00A0CMS, до\u00A0публикации.', en: 'You will be able to check an article right in the CMS, before it is published.' } },
  { title: { ru: 'Служба поддержки', en: 'Support desk' }, text: { ru: 'Ответ помощника можно будет проверить перед отправкой клиенту.', en: 'You will be able to check the assistant’s answer before it goes to the customer.' } },
  { title: { ru: 'Документация', en: 'Documentation' }, text: { ru: 'Проверку текста можно будет добавить в\u00A0сборку.', en: 'You will be able to add the text check to the build.' } },
  { title: { ru: 'Магазин', en: 'Shop' }, text: { ru: 'Описания товаров можно будет вычитать, а\u00A0слова\u00A0— сверить с\u00A0нормативными словарями.', en: 'You will be able to proofread product descriptions and check the words against normative dictionaries.' } },
];

/** The one sentence where the word «partnership» may stand; the guard wants it on the page exactly once. */
export const DISCLAIMER: L = { ru: 'Названия принадлежат их\u00A0владельцам, упоминание не\u00A0означает партнёрства.', en: 'The names belong to their owners; mentioning them does not imply a partnership.' };

export const TEXT = {
  lead: { ru: 'ru-text\u00A0— открытый навык вычитки русского текста для ИИ-инструментов. Он уже работает там, где люди пишут вместе с\u00A0нейросетью. Дальше\u00A0— открытые замеры, правила для любого чата и\u00A0вход по\u00A0кнопке.', en: 'ru-text is an open skill, a set of rules an AI model follows, for proofreading Russian text inside AI tools. It already works where people write together with a model. Next come open measurements, rules for any chat and sign-in with one button.' },
  keyNow: { ru: 'уже работает', en: 'works today' },
  keyNext: { ru: 'появится', en: 'to come' },
  directions: { ru: 'Это направления, а\u00A0не\u00A0обещания с\u00A0датами: порядок может поменяться.', en: 'These are directions, not promises with dates: the order may change.' },
  releases: { ru: 'Что даёт каждая версия', en: 'What each release brings' },
  released: { ru: 'уже вышла', en: 'released' },
  since: { ru: 'с\u00A0версии', en: 'from release' },
  later: { ru: 'дальше', en: 'later' },
  pairs: { ru: 'Сейчас и\u00A0потом', en: 'Now and next' },
  now: { ru: 'Сейчас', en: 'Now' },
  next: { ru: 'Станет', en: 'Next' },
  models: { ru: 'Нейросети и\u00A0помощники', en: 'AI models and assistants' },
  models1: { ru: 'Попросите нейросеть дважды поправить один и\u00A0тот же текст, и\u00A0ответы могут не\u00A0совпасть. Она каждый раз заново решает, что считать ошибкой, и, убирая канцелярит, может переписать и\u00A0живую фразу.', en: 'Ask a model to edit the same text twice, and the answers may differ. Each time it decides anew what counts as a mistake, and while clearing out officialese it may rewrite a lively phrase too.' },
  models2: { ru: 'Правила ru-text дают ей постоянную мерку: что исправить, что оставить и\u00A0как назвать причину. Мерка одна и\u00A0та же в\u00A0Claude, ChatGPT и\u00A0любом другом помощнике.', en: 'The ru-text rules give it a constant yardstick: what to fix, what to leave and how to name the reason. The yardstick is the same in Claude, ChatGPT and any other assistant.' },
  models3: { ru: 'Навык помогает нейросети судить о\u00A0смысле, стиле и\u00A0грамматике. Сервер возьмёт на\u00A0себя то, чего она не\u00A0видит: отличит обычный пробел от\u00A0неразрывного, сосчитает знаки, сверит слова со\u00A0словарями.', en: 'The skill helps the model judge meaning, style and grammar. The server will take on what the model does not see: it will tell an ordinary space from a non-breaking one, count characters and check words against dictionaries.' },
  worksNow: { ru: 'работает сейчас', en: 'works now' },
  today: { ru: 'Сейчас текст идёт от\u00A0нейросети сразу к\u00A0вам. Этот путь останется и\u00A0с\u00A0сервером.', en: 'Today the text goes from the model straight to you. That path will stay when the server arrives.' },
  connect: { ru: 'Как подключить', en: 'How to connect' },
  where: { ru: 'Где', en: 'Where' },
  from30: { ru: 'С\u00A03.0', en: 'From 3.0' },
  from31: { ru: 'С\u00A03.1', en: 'From 3.1' },
  none: { ru: 'пока нет', en: 'not yet' },
  same: { ru: 'без изменений', en: 'no change' },
  yourself: { ru: 'Короткие правила и\u00A0папку с\u00A0навыком вы добавляете сами.', en: 'You add the short rules and the skill folder yourself.' },
  numbers: { ru: 'Проект в\u00A0цифрах', en: 'The project in numbers' },
  over: { ru: 'более', en: 'over' },
  rules: { ru: 'правил, примеров, словарных статей и\u00A0исключений', en: 'rules, examples, dictionary entries and exceptions' },
  places: { ru: 'площадок, для которых есть инструкция', en: 'platforms with instructions' },
  stars: { ru: 'звёзд на\u00A0GitHub', en: 'stars on GitHub' },
  asOf: { ru: 'Данные на\u00A0{date}.', en: 'As of {date}.' },
  measure: { ru: 'Открытые замеры', en: 'Open measurements' },
  measure1: { ru: 'На\u00A0GitHub открыто {cases} текстов, где отмечено, что навык должен найти, а\u00A0что оставить как есть.', en: 'The open repository holds {cases} texts where it is marked what the skill must find and what it must leave as it is.' },
  measure2: { ru: 'С\u00A0версии 3.0 там\u00A0же появятся результаты: с\u00A0датой, моделью и\u00A0методом, включая неудачные случаи.', en: 'From release 3.0 the results will be there too: with the date, the model and the method, failed cases included.' },
  integrations: { ru: 'Интеграции', en: 'Integrations' },
  integrations1: { ru: 'ru-text можно встроить туда, где тексты уже пишут и\u00A0проверяют. Один способ доступен сейчас, три появятся.', en: 'ru-text can be built in where texts are already written and checked. One way is available now, three are to come.' },
  when: { ru: 'Когда', en: 'When' },
  who: { ru: 'Кому подходит', en: 'Who it suits' },
  need: { ru: 'Что нужно', en: 'What you need' },
  uses: { ru: 'Где это пригодится', en: 'Where it helps' },
  task: { ru: '[Расскажите автору о\u00A0своей задаче](https://t.me/nafigator): какие это тексты, где их\u00A0пишут и\u00A0кто проверяет.', en: '[Tell the author about your task](https://t.me/nafigator): what the texts are, where they are written and who checks them.' },
  contact: { ru: 'Написать автору', en: 'Write to the author' },
  contact1: { ru: 'Арсений Камышев: [contact@ru-text.org](mailto:contact@ru-text.org) или Telegram [@nafigator](https://t.me/nafigator). Расскажите, где вы пишете и\u00A0чего вам не\u00A0хватает.', en: 'Arseniy Kamyshev: [contact@ru-text.org](mailto:contact@ru-text.org) or Telegram [@nafigator](https://t.me/nafigator). Say where you write and what you find missing.' },
  contact2: { ru: 'Правила, тексты для проверки и\u00A0история версий\u00A0— [на\u00A0GitHub](https://github.com/talkstream/ru-text).', en: 'The rules, the test texts and the release history are [in the repository on GitHub](https://github.com/talkstream/ru-text).' },
} as const satisfies Record<string, L>;
