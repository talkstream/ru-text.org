// /law/: what the law on the Russian language asks of a shop, an advertisement, a newspaper and an office, by its own words and by those of the two services
// that watch over it. Every line of the page rests on a fact of this list: the page it is read on, the words of that page, the day it was opened.
// The author's word: 28.12.2026, with the example changed and drawings added. To check again: open every address, compare the words, change the day.
export const LAW_APPROVED = true as boolean;
export const READ_ON = '2026-12-28';

export interface Fact { readonly url: string; readonly quote: string }
export const FACTS = {
  article: {
    url: 'https://legalacts.ru/doc/ZZPP/glava-i/statja-10.1/',
    quote: 'Информация, предназначенная для публичного ознакомления потребителей, должна быть выполнена на русском языке как государственном языке Российской Федерации',
  },
  since: {
    url: 'https://www.consultant.ru/document/cons_doc_LAW_508347/5bdc78bf7e3015a0ea0c0ea5bef708a6c79e2f0a/',
    quote: 'Статьи 1 и 4 настоящего Федерального закона вступают в силу с 1 марта 2026 года',
  },
  consumer: {
    url: 'https://zpp.rospotrebnadzor.ru/news/federal/574346',
    quote: 'посредством сайтов, страниц сайтов в информационно-телекоммуникационной сети «Интернет», которые также являются общедоступными местами',
  },
  names: {
    url: 'https://zpp.rospotrebnadzor.ru/news/federal/574346',
    quote: 'Вариант не подходит для индивидуального предпринимателя, так как фирменное наименование может зарегистрировать только организация',
  },
  goods: {
    url: 'https://zpp.rospotrebnadzor.ru/news/federal/574346',
    quote: 'на русском языке, уже разрешен в статье 8 Закона № 2300-1',
  },
  order: {
    url: 'https://zpp.rospotrebnadzor.ru/news/federal/574346',
    quote: 'Beauty Studio и Бьюти Студия не соответствуют по содержанию',
  },
  loans: {
    url: 'https://legalacts.ru/doc/prikaz-fas-rossii-ot-28122023-n-107923-ob-utverzhdenii/',
    quote: 'неологизмы, возникшие путем заимствования слов из иностранных языков, не являются иностранными словами',
  },
  fineConsumer: {
    url: 'https://www.consultant.ru/document/cons_doc_LAW_34661/59f86440655bf2aec393fd031c5a4bc13cfcdc17/',
    quote: 'на должностных лиц в размере от пятисот до одной тысячи рублей; на юридических лиц - от пяти тысяч до десяти тысяч рублей',
  },
  trader: {
    url: 'https://legalacts.ru/kodeks/KOAP-RF/razdel-i/glava-2/statja-2.4/',
    quote: 'Лица, осуществляющие предпринимательскую деятельность без образования юридического лица, совершившие административные правонарушения, несут административную ответственность как должностные лица',
  },
  small: {
    url: 'https://legalacts.ru/kodeks/KOAP-RF/razdel-i/glava-4/statja-4.1.2/',
    quote: 'назначается в размере от половины минимального размера (минимальной величины) до половины максимального размера (максимальной величины) административного штрафа',
  },
  warning: {
    url: 'https://legalacts.ru/kodeks/KOAP-RF/razdel-i/glava-4/statja-4.1.1/',
    quote: 'не подлежит замене на предупреждение в случае совершения административного правонарушения, предусмотренного статьями',
  },
  court: {
    url: 'https://zpp.rospotrebnadzor.ru/news/federal/593723',
    quote: 'Управление направило иски в суды о прекращении противоправных действий продавцов и исполнителей услуг',
  },
  duty: {
    url: 'https://www.consultant.ru/document/cons_doc_LAW_52444/88a3c7847a401606f7eea1da139ad9547546e5e6',
    quote: 'искового заявления неимущественного характера: - для физических лиц - 3 000 рублей ; - для организаций - 20 000 рублей',
  },
  breach: {
    url: 'https://zpp.rospotrebnadzor.ru/news/federal/593723',
    quote: 'В противном случае их использование будет расцениваться как нарушение',
  },
  guide: {
    url: 'https://rulaws.ru/acts/Rukovodstvo-po-soblyudeniyu-obyazatelnyh-trebovaniy-pri-osuschestvlenii-federalnogo-gosudarstvennogo-ko-solt-bufchjgh/',
    quote: 'не все англицизмы можно отнести к государственному русскому языку, а только те, которые содержатся в Словаре иностранных слов',
  },
  dictionary: {
    url: 'https://ruslang.ru/sites/default/files/doc/normativnyje_slovari/slovar_inostr_slov.pdf',
    quote: 'Ввиду ограниченного объема Словаря в словник не включаются слова иноязычного происхождения, заимствованные русским языком до XVIII века',
  },
  ads: {
    url: 'https://www.garant.ru/products/ipo/prime/doc/413982747/',
    quote: 'допускается использование иностранных слов и выражений, если одновременно в рекламе присутствует их идентичный перевод на русский язык',
  },
  notAds: {
    url: 'https://www.garant.ru/products/ipo/prime/doc/413982747/',
    quote: 'а также вывески и указатели, не содержащие сведений рекламного характера',
  },
  adsLocal: {
    url: 'https://tyumen.fas.gov.ru/news/12595',
    quote: 'признало рекламу с использованием иностранных слов без перевода нарушением и выдало ООО «Альпина маркет» обязательное для исполнения предписание',
  },
  adsGuide: {
    url: 'https://legalacts.ru/doc/prikaz-fas-rossii-ot-28122023-n-107923-ob-utverzhdenii/',
    quote: 'возбуждение дела по признакам нарушения законодательства о рекламе в части нарушения только части 11 статьи 5 Федерального закона "О рекламе" не предусмотрено',
  },
  fineAds: {
    url: 'https://legalacts.ru/kodeks/KOAP-RF/razdel-ii/glava-14/statja-14.3/',
    quote: 'на должностных лиц - от четырех тысяч до двадцати тысяч рублей; на юридических лиц - от ста тысяч до пятисот тысяч рублей',
  },
  state: {
    url: 'https://www.consultant.ru/document/cons_doc_LAW_53749/22277adf3d159e8c071d2a73161373398e4b13b3/',
    quote: 'за исключением иностранных слов, которые не имеют общеупотребительных аналогов в русском языке и перечень которых содержится в нормативных словарях',
  },
  spheres: {
    url: 'https://www.consultant.ru/document/cons_doc_LAW_53749/4f8f696dc43e2fb3765d8c428d6a13139b5e2d62/',
    quote: 'равнозначными по размещению и техническому оформлению (иметь одинаковые параметры - цвет, тип и размер шрифта)',
  },
} as const satisfies Record<string, Fact>;

/** The fines in roubles, from the least to the most: article 14.8 for a sign and a website, article 14.3 for an advertisement. A sole trader answers as an official
 * (`trader`), a small one pays half of what a company does (`small`). tests/law.test.mjs holds the numbers to the words of `fineConsumer` and `fineAds`. */
export type Fine = readonly [least: number, most: number];
export const FINES = {
  signs: { trader: [500, 1000], small: [2500, 5000], company: [5000, 10_000] },
  ads: { trader: [4000, 20_000], small: [50_000, 250_000], company: [100_000, 500_000] },
} as const satisfies Record<string, Record<'trader' | 'small' | 'company', Fine>>;
/** The court fee of a claim that is not about money (`duty`): whoever loses pays it. */
export const DUTY = { trader: 3000, company: 20_000 } as const;
/** «5 000–10 000 ₽» and “₽5,000–10,000”; one number alone is the most a fine comes to. */
export function fineText(sum: Fine | readonly [number], locale: 'ru' | 'en'): string {
  const text = sum.map((n) => String(n).replace(/\B(?=(\d{3})+$)/g, locale === 'ru' ? '\u00A0' : ',')).join('–');
  return locale === 'ru' ? `${text}\u00A0₽` : `₽${text}`;
}

/** The nine borrowings Rospotrebnadzor names in its guide, looked up in the file of the dictionary of this day. The words instead are ours. */
export const DICTIONARY_OF = '2026-11-03';
export interface Loan { readonly word: string; readonly listed: boolean; readonly instead?: string }
export const LOANS: readonly Loan[] = [
  { word: 'блог', listed: true },
  { word: 'нетворкинг', listed: true },
  { word: 'кешбэк', listed: false, instead: 'возврат части денег' },
  { word: 'шопинг', listed: false, instead: 'покупки' },
  { word: 'лайфхак', listed: false, instead: 'полезный приём' },
  { word: 'свайп', listed: false, instead: 'смахивание' },
  { word: 'хайп', listed: false, instead: 'шумиха' },
  { word: 'донат', listed: false, instead: 'пожертвование' },
  { word: 'окей', listed: false, instead: 'хорошо' },
];
