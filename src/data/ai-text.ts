// The seventeen tells of /ai-text/, for a reader who looks with his own eyes: a plain name and what he sees. The pair and the case where the
// device is no tell are in src/data/tells.ts.
// Texts write U+00A0 as the escape \u00A0.
import { fold, ruleText, type TellPair } from '../lib/tells.ts';

export interface Seen { id: number; name: string; see: string }
export interface Group { id: string; heading: string; items: readonly Seen[] }

export const GROUPS: readonly Group[] = [
  { id: 'voice', heading: 'Текст разговаривает с\u00A0вами', items: [
    { id: 8, name: 'Реплика из\u00A0чата', see: 'В\u00A0тексте остались слова помощника: «отличный вопрос», «готов помочь», «надеюсь, это помогло».' },
    { id: 9, name: 'Пустое вступление', see: 'Автор зовёт разобраться или обещает рассказать о\u00A0важном. Уберите вступление и\u00A0проверьте, потерял ли текст смысл.' },
    { id: 10, name: 'Обещание честности', see: 'Текст сам называет себя честным: «честный разбор», «вся правда», «без прикрас». Проверить это по\u00A0тексту нельзя.' },
    { id: 7, name: 'Самопохвала', see: '«Без воды», «простыми словами», «коротко и\u00A0ясно». Достоинство объявлено, а\u00A0показать его автор забыл.' },
  ] },
  { id: 'substance', heading: 'Слов много, сведений мало', items: [
    { id: 12, name: 'Фраза ни о\u00A0чём', see: 'Результат «зависит от разных факторов», у\u00A0дела «есть своя специфика». Какие факторы и\u00A0какая специфика, автор не\u00A0пишет.' },
    { id: 13, name: 'Исследования без имени', see: '«Учёные доказали», «эксперты отмечают», «принято считать». Кто это сказал и\u00A0когда, найти нельзя.' },
    { id: 3, name: 'Объяснение понятного', see: 'Мысль тут же повторяют другими словами: «то есть», «проще говоря». Число пересказывают словом.' },
    { id: 14, name: 'Переписка вместо статьи', see: 'Заголовки задают вопросы, абзацы на\u00A0них отвечают, а\u00A0своей мысли у\u00A0автора нет. Смотрите на\u00A0текст целиком: по\u00A0одной фразе этого не\u00A0видно.' },
    { id: 15, name: 'Статья для поисковика', see: 'Одно и\u00A0то\u00A0же словосочетание стоит в\u00A0заголовке, в\u00A0первом абзаце и\u00A0дальше, хотя хватило\u00A0бы слова «она». Здесь тоже нужен весь текст.' },
  ] },
  { id: 'constructions', heading: 'Одни и\u00A0те\u00A0же обороты', items: [
    { id: 6, name: 'Ложное противопоставление', see: 'Автор отвергает то, чего никто не\u00A0говорил, чтобы эффектно подать своё: «дело не\u00A0в\u00A0этом, а\u00A0в\u00A0том».' },
    { id: 16, name: 'Пустое «не\u00A0только, но\u00A0и»', see: 'Вторая часть обещает добавку и\u00A0повторяет первую другими словами.' },
    { id: 11, name: 'Обязательная тройка', see: 'Три прилагательных подряд, три пункта в\u00A0каждом списке. Уберите один элемент: если ничего не\u00A0изменилось, его добавили для ритма.' },
    { id: 4, name: 'Спор с\u00A0невидимкой', see: '«Но на\u00A0самом деле», «однако на\u00A0практике». Возражение есть, а\u00A0кому возражают, непонятно.' },
    { id: 5, name: 'Вещь с\u00A0характером', see: 'Программа «не\u00A0хочет» сохранять файл, модель «осознала» ошибку. Неживому приписали волю.' },
  ] },
  { id: 'marks', heading: 'Знаки и\u00A0ритм', items: [
    { id: 1, name: 'Частокол из\u00A0тире', see: 'В\u00A0абзаце больше двух тире, и\u00A0часть стоит там, где подошло\u00A0бы двоеточие или запятая.' },
    { id: 2, name: 'Рубленые фразы', see: 'Одну мысль порезали точками на\u00A0куски, и\u00A0каждый кусок просит паузы.' },
    { id: 17, name: 'Запятая вплотную к\u00A0тире', see: 'Два знака подряд посреди фразы. Правила это разрешают, но\u00A0в\u00A0живых текстах так пишут редко.' },
  ] },
];

/** One dash is no tell, so the pair of AD-1 shows nothing to the eye: here three of its rows stand in one paragraph, word for word. */
type Row = readonly [before: string, after: string];
const ROWS: Readonly<Record<number, readonly Row[]>> = { 1: [['Это — важно', 'Это важно'], ['Он пришёл — и замолчал', 'Он пришёл и\u00A0замолчал'], ['Всё готово — можно начинать', 'Всё готово; можно начинать']] };

/** The example of a tell: its pair, or the rows above. A row the rule does not have stops the build. */
export function exampleOf(pair: TellPair, addenda: string, rows = ROWS): { before: string; after: string } {
  const own = rows[pair.id];
  if (!own) return { before: pair.before, after: pair.after };
  const rule = ruleText(addenda, pair.id);
  for (const [before, after] of own) if (!rule.includes(`| ${fold(before)} | ${fold(after)} |`)) throw new Error(`AD-${pair.id}: «${before}» is not a row of the rule`);
  return { before: `${own.map((r) => r[0]).join('. ')}.`, after: `${own.map((r) => r[1]).join('. ')}.` };
}

/** The words of «Было» that are the tell itself: the wave stands under them. The rest of the sentence is no fault. */
export const MARKS: Readonly<Record<number, readonly string[]>> = {
  1: ['—', '—', '—'],
  2: ['Это было продумано. Каждое слово.'],
  3: ['— это почти треть бюджета'],
  4: ['Но на самом деле'],
  5: ['заставили'],
  6: ['не в модели, а'],
  7: ['и без всякой магии'],
  8: ['Вы абсолютно правы'],
  9: ['Важно понимать, что'],
  10: ['Честный разбор'],
  11: ['прозрачным, предсказуемым и управляемым'],
  12: ['различных факторов'],
  13: ['Исследования показывают'],
  14: ['А что такое ETag?'],
  15: ['Купить кофемашину в Москве'],
  16: ['не только интерфейс, но и внешний вид'],
  17: [', —'],
};

/** What the corpus says about models, word for word (skills/ru-text/references/addenda.md); the page retells it. */
export const NO_MODELS = 'These tells skew by training era and instruction-tuning style rather than by any single vendor; a breakdown by specific model family is intentionally omitted as unverifiable and fast-dating.';

/** Every tell of the corpus stands on the page once, with a name and a description. */
export function groupProblems(groups: readonly Group[], known: readonly number[]): string[] {
  const out: string[] = [];
  const ids = groups.flatMap((g) => g.items.map((i) => i.id));
  for (const id of known) if (ids.filter((i) => i === id).length !== 1) out.push(`AD-${id} stands ${ids.filter((i) => i === id).length} times, not once`);
  for (const id of ids) if (!known.includes(id)) out.push(`AD-${id} is not a tell of the corpus`);
  for (const i of groups.flatMap((g) => g.items)) if (!i.name || i.see.length < 40) out.push(`AD-${i.id} has no plain description`);
  return out;
}
