// The page /new/: what a reader has got from 2.0 to 3.0, told in six changes, one structure for both languages. The full list of releases is /changelog/, what comes
// next is taken from roadmap.ts and is not written here. An example is quoted from the file named beside it (tests/whats-new.test.mjs reads them all), and the days of
// the releases come from the CHANGELOG.md of the plugin. A change says what is different in the rules; how often a model obeys is said only where it was measured.
import type { L } from './roadmap.ts';
import { TELL_PAIRS } from './tells.ts';
import ANSWER from './answer.json' with { type: 'json' };

/** The tell shown as an example, one of the eight of 2.0.0; its pair is the one of /ai-text/. */
export const TELL = TELL_PAIRS.find((p) => p.id === 10)!;
/** The tells before 2.0 and the ones it brought. Source: CHANGELOG.md, 1.10.0 (AD-1 to AD-9 are there) and 2.0.0, «Added» (AD-10 to AD-17). */
export const TELLS = { before: TELL_PAIRS.filter((p) => p.id <= 9).length, added: TELL_PAIRS.filter((p) => p.id > 9).length } as const;

/** One recorded answer on case 32 of the open set: a line to a colleague and a letter to a client in one text. The full check by the model of measure.ts with the
 * skill of 3.0, 26.12.2026 (the run of the 35 open texts that is counted in the CHANGELOG.md of the plugin); what is quoted here is quoted letter for letter. */
export const SPOKEN = { file: 'tools/golden/32-particles-by-register/text.md', on: '2026-12-26', colleague: 'Ну что ж, по\u00A0«Ромашке» я\u00A0всё собрал.', client: 'Ну что ж, расширение тарифа мы согласовали.', mark: 'Ну что ж,', after: 'Расширение тарифа мы согласовали.' } as const;
/** A line of its list «Не проверено». */
export const UNSEEN = { text: 'R30, неразрывный пробел после однобуквенных слов\u00A0— 4 места: «я\u00A0всё» · «в\u00A015:00» · «в\u00A0тот день» · «С\u00A0уважением»', places: ['я всё', 'в 15:00', 'в тот день', 'С уважением'] } as const;

const paragraphs = (s: string): string[] => s.split(/\n{2,}/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim());
/** The letter of the recorded answer (answer.json) before the edit and after it, as paragraphs. The answer goes on with its list of edits: that is not the letter. */
export const LETTER = { before: paragraphs(ANSWER.text), after: paragraphs(ANSWER.with.split('\n\n**')[0]) } as const;
const FORMS: Record<string, string> = { one: 'слово', few: 'слова', many: 'слов' };
/** «43 слова», “43 words”. */
export const counted = (n: number, en: boolean): string => `${n}\u00A0${en ? 'words' : FORMS[new Intl.PluralRules('ru').select(n)] ?? 'слов'}`;
export const wordsOf = (letter: readonly string[]): number => letter.join(' ').split(/\s+/).length;
/** Its first sentence and the first edit of the list, with the reason the answer gives. */
export const FIRST = { before: LETTER.before[1], mark: 'Довожу до Вашего сведения, что', after: LETTER.after[1], why: 'Канцелярский зачин: суть лучше назвать сразу' } as const;

/** Advice without a source. Source: case 15 of the open set for the sentence, addenda-substance.md, AD-13.2 (3.0.0), for the question. */
export const ADVICE = { file: 'tools/golden/15-neuroslop-hollow-attribution/text.md', text: 'Специалисты рекомендуют учитывать целый ряд особенностей', mark: 'Специалисты рекомендуют', ask: { file: 'skills/ru-text/references/addenda-substance.md', quote: '[уточнить: кто рекомендует]' } } as const;

/** What the server answers to the phrase of /connect/, «Как проверить, что работает». Source: a run of `ru_check` of the engine the server runs (packages/mcp-core of the
 * service), 28.12.2026: R30, R34 and R15 are mended, the word «месяце» stands and has a hint of its own. */
export const SERVED = { before: 'В январе месяце цена составила 12000 рублей - это на 5% ниже.', marks: ['12000', ' - '], after: 'В\u00A0январе месяце цена составила 12\u202F000 рублей\u00A0— это на 5% ниже.' } as const;
/** The day the server opened. Source: the sign-ins of data/connect.ts and the papers of the service, in force from that day. */
export const SERVER_OPENED = '2026-12-27';

/** The words along the way from 2.0; the two of what is to come are lines of the roadmap (PATH in roadmap.ts). `now`: the release this page is about. */
export const WAY: readonly { release: string; text: L; now?: true }[] = [
  { release: '2.0', text: { ru: 'Узнаёт больше штампов нейросети', en: 'Spots more AI clichés' } },
  { release: '2.3', text: { ru: 'Бережёт живую речь', en: 'Leaves natural speech alone' } },
  { release: '2.12', text: { ru: 'Говорит, чего не\u00A0видит', en: 'Says what it cannot see' } },
  { release: '3.0', text: { ru: 'Реже теряет смысл, а\u00A0знаки правит сервер', en: 'Loses meaning less often; a server fixes the characters' }, now: true },
];

/** `{name}` is a slot of the page; an empty English or Russian line is one the other language alone needs. */
export const NEW = {
  lead: { ru: 'ru-text\u00A0— это правила, по\u00A0которым ChatGPT, Claude и\u00A0другие ИИ вычитывают русский текст. С\u00A0июля по\u00A0декабрь ИИ с\u00A0этими правилами стал узнавать больше штампов нейросети, беречь живую речь и\u00A0реже терять смысл. Ещё открылся сервер: программа, которая правит знаки без нейросети.', en: 'ru-text is a set of rules that ChatGPT, Claude and other AIs follow when they proofread Russian text. From July to December an AI with these rules came to spot more AI clichés, to leave natural speech alone and to lose meaning less often. There is now a server too: a program that sets the characters right without an AI model.' },
  release: { ru: 'Версия {v}, {date}', en: 'Release {v}, {date}' },
  was: { ru: 'Было', en: 'Before' },
  became: { ru: 'Стало', en: 'After' },
  why: { ru: 'Почему', en: 'Why' },
  tells: { ru: 'Узнаёт больше штампов нейросети', en: 'Spots more AI clichés' },
  tells1: { ru: 'Признаков ИИ-текста было {before}, стало\u00A0{all}. Среди новых\u00A0— обещание честности, «исследования показывают» без источника, пустое «не\u00A0только… но\u00A0и». Писала\u00A0ли текст машина, они не\u00A0докажут, но\u00A0без них он обычно лучше.', en: 'There were {before} tells of AI-written text, now there are {all}. Among the new ones are a promise of honesty, “studies show” with no source and an empty “not only… but also”. They do not prove that a machine wrote the text, but a text is usually better without them.' },
  tellsPic: { ru: 'Сверху\u00A0— сколько признаков было, снизу\u00A0— сколько стало. Красный\u00A0— тот, что в\u00A0примере.', en: 'Above, the tells there were; below, the tells there are now. The red one is in the example.' },
  tellsWhy: { ru: 'Называть свой текст честным незачем: это видно по\u00A0фактам.', en: 'A text need not call itself honest: the facts show it.' },
  spoken: { ru: '«Ну» и\u00A0«кстати» остаются', en: '“Ну” and “кстати” stay' },
  spoken1: { ru: 'Раньше правила велели убирать такие слова везде, даже из\u00A0живой реплики. Теперь в\u00A0личном блоге, чате и\u00A0переписке с\u00A0коллегами «ну», «кстати» и\u00A0«как-то» на\u00A0своём месте.', en: 'The rules used to remove such words everywhere, even from a lively line. Now “ну” (“well”), “кстати” (“by the way”) and “как-то” (“somehow”) keep their place in a personal blog, a chat and messages to colleagues.' },
  spokenPic: { ru: 'Слово «ну» стоит в\u00A0строке на\u00A0своём месте.', en: 'The word “ну” (“well”) stands in its line, in its place.' },
  spokenWas: { ru: 'Коллеге', en: 'Colleague' },
  spokenNote: { ru: 'Одно и\u00A0то\u00A0же слово в\u00A0одном тексте: в\u00A0реплике коллеге осталось, из\u00A0письма клиенту ушло. Ответ {model} с\u00A0ru-text\u00A03.0, {date}.', en: 'The same word in one text: it stayed in a line to a colleague and left a letter to a client. The answer is by {model} with ru-text 3.0, {date}.' },
  spokenClient: { ru: 'Клиенту', en: 'Client' },
  spokenGloss: { ru: '', en: 'Well then, I have put everything on Romashka together.' },
  spokenClientGloss: { ru: '', en: 'Well then, we have agreed on the wider plan.' },
  spokenNowGloss: { ru: '', en: 'We have agreed on the wider plan.' },
  unseen: { ru: 'Не\u00A0видит\u00A0— так и\u00A0говорит', en: 'If it cannot see, it says so' },
  unseen1: { ru: 'Неразрывный пробел держит «в» и\u00A0«начале» на\u00A0одной строке. С\u00A0виду он такой\u00A0же, как обычный, и\u00A0нейросеть их не\u00A0различает. Раньше она угадывала. Теперь полная проверка (просьба «прогони ru-text») выписывает такие места в\u00A0список «Не\u00A0проверено». Поставьте пробелы сами или отдайте текст серверу: он их видит.', en: 'A non-breaking space keeps “в” and “начале” (“in the beginning”) on one line. It looks just like an ordinary one, and a model cannot tell them apart. It used to guess. Now the full check (ask for it with “прогони ru-text”, “run ru-text”) puts such places in a list called “Not verified”. Set the spaces yourself or give the text to the server: it can see them.' },
  unseenNote: { ru: 'Строка из\u00A0того\u00A0же ответа. R30\u00A0— номер правила.', en: 'A line of the same answer. R30 is the number of the rule.' },
  unseenGloss: { ru: '', en: 'R30, a non-breaking space after one-letter words, 4 places: “I… everything”, “at 15:00”, “on that day”, “With respect”.' },
  edit: { ru: 'Скажите «вычитай»\u00A0— и\u00A0получите правку', en: 'Say “вычитай” and get an edit' },
  edit1: { ru: 'Раньше по\u00A0этому слову могла начаться полная проверка. Теперь ИИ сразу возвращает исправленный текст и\u00A0список правок, а\u00A0правило называет словами. Полную проверку просят иначе: «прогони ru-text». Теперь она всегда смотрит грамматику и\u00A0пунктуацию.', en: 'That word, “proofread”, could once start the full check. Now the AI returns the corrected text and a list of edits right away, and names each rule in words. The full check has a request of its own: “прогони ru-text” (“run ru-text”). It now always looks at grammar and punctuation.' },
  letterWas: { ru: 'до\u00A0правки', en: 'before the edit' },
  letterNow: { ru: 'после правки', en: 'after the edit' },
  letterPic: { ru: 'Деловое письмо, каждая полоска\u00A0— слово. Красное начало исчезло целиком.', en: 'A business letter, a bar for every word. The red opening has gone altogether.' },
  letterWasGloss: { ru: '', en: 'I bring to your attention that, in connection with the necessity of clarifying a number of points on the project, it is necessary for us to organize a meeting.' },
  letterNowGloss: { ru: '', en: 'We need to meet to settle a few questions on the project.' },
  letterWhy: { ru: '', en: 'An officialese opening: it is better to say the point at once' },
  letterBy: { ru: 'Ответ {model} с\u00A0ru-text {v}, {date}.', en: 'The answer is by {model} with ru-text {v}, {date}.' },
  letterAll: { ru: 'Ответ целиком', en: 'The whole answer' },
  loss: { ru: 'Смысл теряется реже', en: 'Meaning is lost less often' },
  loss1: { ru: 'Правка не\u00A0должна менять мысль. Теперь об\u00A0этом есть отдельное правило: фактов не\u00A0дописывать; числа, имена, даты и\u00A0цитаты менять, только если этого требует другое правило; результат сверять с\u00A0исходным текстом.', en: 'An edit must not change the thought. Now there is a rule of its own about it: add no facts; change numbers, names, dates and quotations only where another rule requires it; compare the result with the source text.' },
  lossPic: { ru: 'Судьи, нейросети GPT, Gemini и\u00A0Claude, посмотрели {texts}\u00A0текста после полной проверки, по\u00A0{marks}\u00A0ответа на\u00A0версию. Столько раз они отметили потерю смысла. Проверку делала {model}, {date}; обеим версиям сказали беречь смысл. Замечаний у\u00A03.0 меньше, {found}\u00A0против\u00A0{foundWas}, но\u00A0таких, что портят текст, не\u00A0убавилось: {harm}\u00A0против\u00A0{harmWas}.', en: 'The judges, the AI models GPT, Gemini and Claude, looked at {texts}\u00A0texts after a full check, {marks}\u00A0verdicts for each release. This is how many times they marked a lost meaning. The check was run by {model}, {date}; both releases were told to keep the meaning. Release 3.0 made fewer remarks, {found}\u00A0against\u00A0{foundWas}, but no fewer that spoil the text: {harm}\u00A0against\u00A0{harmWas}.' },
  version: { ru: 'Версия {v}', en: 'Release {v}' },
  versionEve: { ru: 'Версия 3.0 накануне выпуска', en: 'Release 3.0, the day before it came out' },
  phrase: { ru: 'Фраза', en: 'Phrase' },
  asks: { ru: 'Вопрос', en: 'Question' },
  adviceNote: { ru: 'Чей это совет, знает только автор. ИИ оставляет фразу как есть и\u00A0спрашивает.', en: 'Only the author knows whose advice it is. The AI leaves the sentence as it is and asks.' },
  adviceGloss: { ru: '', en: 'Specialists recommend taking a whole range of factors into account' },
  askGloss: { ru: '', en: '[to be specified: who recommends it]' },
  server: { ru: 'Рядом открылся сервер', en: 'There is a server too' },
  server0: { ru: 'Работает с\u00A0{date}', en: 'Open since {date}' },
  server1: { ru: 'Это программа без нейросети: ваш ИИ отправляет ей текст и\u00A0получает правки. Она читает каждый знак, отличает неразрывный пробел от\u00A0обычного и\u00A0ставит его сама, а\u00A0заимствования ищет в\u00A0нормативных словарях. Пока правила не\u00A0изменились, один и\u00A0тот\u00A0же текст правит одинаково. О\u00A0смысле и\u00A0живой речи не\u00A0судит: «ну» отметит и\u00A0в\u00A0чате.', en: 'It is a program without an AI model: your AI sends it a text and gets the edits back. It reads every character, tells a non-breaking space from an ordinary one, sets it by itself and looks borrowed words up in the normative dictionaries. Until the rules change, it edits the same text the same way. It does not judge meaning or natural speech: it will mark “ну” in a chat too.' },
  serverPic: { ru: 'Красным показано то, чего не\u00A0видно в\u00A0тексте: неразрывный пробел.', en: 'The red block is what a text does not show: a non-breaking space.' },
  serverNote: { ru: 'Про «в\u00A0январе месяце» сервер подсказывает отдельно: хватит и\u00A0«в\u00A0январе». Убирать\u00A0ли слово, решаете вы.', en: '“В\u00A0январе месяце” (“in the month of January”) gets a hint of its own: “в\u00A0январе” (“in January”) is enough. Whether to drop the word is up to you.' },
  serverWasGloss: { ru: '', en: 'In the month of January the price was 12000 roubles - that is 5% lower.' },
  serverWhere: { ru: 'Подключить сервер можно к\u00A0Claude, Codex, Google Antigravity и\u00A0Grok, а\u00A0к\u00A0ChatGPT\u00A0— пока только на\u00A0тарифах Business, Enterprise и\u00A0Edu.', en: 'You can connect the server to Claude, Codex, Google Antigravity and Grok; in ChatGPT, for now, only on the Business, Enterprise and Edu plans.' },
  serverNowGloss: { ru: '', en: 'The digits are grouped, and a dash replaces the hyphen.' },
  get: { ru: 'Как перейти на\u00A03.0', en: 'How to move to 3.0' },
  getHave: { ru: 'ru-text у\u00A0вас уже есть', en: 'You have ru-text already' },
  getHave1: { ru: 'В\u00A0каталоге ChatGPT уже версия 3.0. В\u00A0Claude нажмите «Check for updates» на\u00A0странице плагинов, то\u00A0есть дополнений. Ставили командой или копировали папку\u00A0— шаги по\u00A0ссылке.', en: 'The directory of ChatGPT already has release 3.0. In Claude, press “Check for updates” on the plugins page. If you used a command or a folder, the steps are behind the link.' },
  getHaveGo: { ru: 'Обновление', en: 'Updating' },
  getSelf: { ru: 'Кавычки и\u00A0тире ставились сами', en: 'Quotation marks and dashes used to come by themselves' },
  getSelf1: { ru: 'Теперь правила включаются, когда вы\u00A0просите. Чтобы ИИ ставил «ёлочки» и\u00A0тире во\u00A0всех русских текстах, добавьте в\u00A0его инструкции строку «Русский текст пиши с\u00A0навыком ru-text».', en: 'Now the rules switch on when you ask. To have the AI set quotation marks and dashes in every Russian text, add a line to its instructions: “Русский текст пиши с\u00A0навыком ru-text” (“Write Russian text with the ru-text skill”).' },
  getChat: { ru: 'Вы пишете в\u00A0«Алисе», ГигаЧате или DeepSeek', en: 'You write in Alice, GigaChat or DeepSeek' },
  getChat1: { ru: 'В\u00A03.0 для них появились короткие правила: одно сообщение, которое вы вставляете в\u00A0чат перед своим текстом.', en: 'Release 3.0 brought short rules for them: one message that you paste into the chat before your text.' },
  getChatGo: { ru: 'Короткие правила', en: 'Short rules' },
  next: { ru: 'Что дальше', en: 'What comes next' },
  later: { ru: 'Потом', en: 'Later' },
  nextNote: { ru: 'Это направления, а\u00A0не\u00A0сроки: порядок может поменяться.', en: 'These are directions, not deadlines: the order may change.' },
  allReleases: { ru: 'Все выпуски по\u00A0датам', en: 'All releases by date' },
} as const satisfies Record<string, L>;
