// The books, guides and tools the rules come from (/rules/, «Источники и литература»): the author, the name, the address where the source has one.
// The whole list, with what each source gave, is references/sources.md of the plugin.
export type Source = readonly [text: string, url?: string];
export const SOURCES: readonly { theme: string; items: readonly Source[] }[] = [
  { theme: 'Типографика и\u00A0вёрстка', items: [
    ['Артём Горбунов, «Типографика и\u00A0вёрстка»'],
    ['А.\u00A0Э.\u00A0Мильчин, Л.\u00A0К.\u00A0Чельцова, «Справочник издателя и\u00A0автора»'],
    ['Советы Бюро Горбунова', 'https://bureau.ru/soviet/'],
    ['Типографская раскладка Ильи Бирмана', 'https://ilyabirman.ru/typography-layout/'],
    ['Журнал Type.today', 'https://type.today'],
  ] },
  { theme: 'Информационный стиль', items: [
    ['Максим Ильяхов, «Пиши, сокращай» и\u00A0«Ясно, понятно»'],
    ['Редполитика Т—Ж', 'https://journal.tinkoff.ru/manual/'],
    ['Гайды Контура', 'https://guides.kontur.ru'],
    ['Яндекс Gravity UI', 'https://gravity-ui.com'],
  ] },
  { theme: 'Язык и\u00A0письмо', items: [
    ['Артемий Лебедев, «Ководство»', 'https://www.artlebedev.ru/kovodstvo/'],
    ['Нора Галь, «Слово живое и\u00A0мёртвое»', 'http://lib.ru/TRANSLATORS/NORA_GAL/slowo.txt'],
    ['Справочники Д.\u00A0Э.\u00A0Розенталя'],
    ['М.\u00A0Ильяхов, Л.\u00A0Сарычева, «Новые правила деловой переписки»'],
    ['UX-практики Ozon', 'https://habr.com/ru/companies/ozontech/articles/821383/'],
    ['ГОСТ\u00A0Р\u00A07.0.12-2011 и\u00A0ГОСТ\u00A07.12-93'],
  ] },
  { theme: 'Инструменты', items: [
    ['Главред', 'https://glvrd.ru'],
    ['Типограф Лебедева', 'https://www.artlebedev.ru/typograf/'],
    ['Орфограммка', 'https://orfogrammka.ru'],
  ] },
];
