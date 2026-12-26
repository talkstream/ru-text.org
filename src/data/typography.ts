// The table «Не так — так» of /rules/: the rows of the table in the plugin's skills/ru-text/SKILL.md, read at the build, with the name of each
// rule in Russian. A row the file gains, loses or renames stops the build, so the page cannot show a rule the skill does not have.

/** The names of the rules, in the words of SKILL.md and in the words of the page. */
export const NAMES: Readonly<Record<string, string>> = {
  'Primary quotes: guillemets': 'Кавычки\u00A0— «ёлочки»',
  'Nested quotes: lapki': 'Кавычки внутри кавычек\u00A0— „лапки“',
  'Em dash, NBSP before it': 'Тире длинное, перед ним неразрывный пробел',
  'En dash for ranges, no spaces': 'Диапазон\u00A0— короткое тире без пробелов',
  'NBSP after single-letter words': 'Неразрывный пробел после «в», «к», «с» и\u00A0других слов в\u00A0одну букву',
  'Ellipsis: single character': 'Многоточие\u00A0— один знак',
  'Digit groups with thin spaces': 'Разряды числа разделяет тонкий пробел',
  'Decimal comma (not dot)': 'Дробная часть\u00A0— после запятой',
  'Ordinal with hyphen': 'Порядковое числительное\u00A0— через дефис',
  'Numero sign': 'Номер\u00A0— знаком «№»',
  'Abbreviations with NBSP': 'Сокращения\u00A0— с\u00A0неразрывным пробелом',
  'Ruble sign after number, NBSP': 'Знак рубля\u00A0— после числа, через пробел',
  'Percent glued (non-GOST)': 'Процент\u00A0— слитно с\u00A0числом',
};
/** The numbers of the rules in references/typography.md: the AI names an edit by them (tests/typography.test.mjs looks every one up). */
export const NUMBERS: Readonly<Record<string, string>> = {
  'Primary quotes: guillemets': 'R1',
  'Nested quotes: lapki': 'R4',
  'Em dash, NBSP before it': 'R13, R16',
  'En dash for ranges, no spaces': 'R21',
  'NBSP after single-letter words': 'R30',
  'Ellipsis: single character': 'R45',
  'Digit groups with thin spaces': 'R53',
  'Decimal comma (not dot)': 'R54',
  'Ordinal with hyphen': 'R55',
  'Numero sign': 'R85',
  'Abbreviations with NBSP': 'R73',
  'Ruble sign after number, NBSP': 'R68',
  'Percent glued (non-GOST)': 'R37',
};
/** What a reader cannot see in the row of the file, told in words: a space that breaks and one that does not, three points and one sign. */
const SEEN: Readonly<Record<string, { wrong: string; right: string }>> = {
  'NBSP after single-letter words': { wrong: '«в» осталось в\u00A0конце строки', right: '«в\u00A0начале» стоит вместе' },
  'Ellipsis: single character': { wrong: '... три точки', right: '… один знак' },
};

export interface TypoRow { name: string; number: string; wrong: string; right: string }
/** The address of a row on /rules/: «R13, R16» is #r13. */
export const rowId = (number: string): string => number.split(',')[0].toLowerCase();
const place = (number: string): number => parseInt(number.slice(1), 10);

/** The rows of the table under «## Typography». The file keeps an order of its own; a reader looks a rule up by its number, so the page goes by it. */
export function typoRows(skill: string, names = NAMES, seen = SEEN): TypoRow[] {
  const section = /^## Typography\n([\s\S]*?)(?=^## )/m.exec(skill)?.[1] ?? '';
  const rows = [...section.matchAll(/^\| ([^|\n]+) \| ([^|\n]+) \| ([^|\n]+) \|$/gm)].map((m) => m.slice(1).map((c) => c.trim())).filter(([rule]) => rule !== 'Rule');
  const found = rows.map(([rule]) => rule);
  const wanted = Object.keys(names);
  if (found.join('\n') !== wanted.join('\n')) throw new Error(`SKILL.md and src/data/typography.ts name different rules of typography: ${[...found.filter((r) => !wanted.includes(r)).map((r) => `+ ${r}`), ...wanted.filter((r) => !found.includes(r)).map((r) => `- ${r}`)].join(', ') || 'the order differs'}`);
  return rows.map(([rule, wrong, right]) => ({ name: names[rule], number: NUMBERS[rule], ...(seen[rule] ?? { wrong, right }) })).sort((a, b) => place(a.number) - place(b.number));
}
