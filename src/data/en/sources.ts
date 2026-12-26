// The sources of the rules (src/data/sources.ts) in English, theme by theme and line by line; the addresses are taken from there. A book keeps its
// Russian title beside the translation: there is no other way to find it.
export const SOURCES_EN: readonly { theme: string; items: readonly string[] }[] = [
  { theme: 'Typography and layout', items: [
    'Artyom Gorbunov, “Typography and Layout” («Типографика и\u00A0вёрстка»)',
    'A.\u00A0Milchin and L.\u00A0Cheltsova, “The Publisher’s and Author’s Handbook” («Справочник издателя и\u00A0автора»)',
    'Tips from Bureau Gorbunov',
    'The typography keyboard layout by Ilya Birman',
    'The Type.today journal',
  ] },
  { theme: 'Information style', items: [
    'Maxim Ilyakhov, “Write, Shorten” («Пиши, сокращай») and “Clear and Understandable” («Ясно, понятно»)',
    'The editorial policy of T—Zh, a magazine about money',
    'The guides of Kontur, a maker of business software',
    'Yandex Gravity UI',
  ] },
  { theme: 'Language and writing', items: [
    'Artemy Lebedev, “Mandership” («Ководство»)',
    'Nora Gal, “The Living Word and the Dead” («Слово живое и\u00A0мёртвое»)',
    'The reference books of D.\u00A0Rozental',
    'M.\u00A0Ilyakhov and L.\u00A0Sarycheva, “New Rules of Business Correspondence” («Новые правила деловой переписки»)',
    'UX practices of Ozon, an online marketplace',
    'GOST\u00A0R\u00A07.0.12-2011 and GOST\u00A07.12-93, Russian state standards on abbreviations',
  ] },
  { theme: 'Tools', items: [
    'Glavred, a checker of information style',
    'Typograf by Lebedev Studio, a corrector of typography',
    'Orfogrammka, a checker of spelling and punctuation',
  ] },
];
