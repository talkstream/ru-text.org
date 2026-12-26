// Sentences that inner pages take from the plugin's files word for word, apart from no-break spaces and
// the dash. scripts/check-copy.mjs, after the build, finds each in its source file AND on its built page:
// a sentence that the plugin edits, or that a page edits by accident, fails the gate.
export interface Quote {
  /** The built page, as a path under dist/ (without index.html); '' is the home page. */
  page: string;
  /** The plugin file the sentence comes from. */
  file: string;
  text: string;
}

export const QUOTES: readonly Quote[] = [
  { page: '', file: 'README.md', text: 'Мысль ваша, а звучит как машина' },
  { page: '', file: 'README.md', text: 'Скажете «пиши разговорно» — будет разговорно.' },
  { page: 'how', file: 'README.md', text: 'Скажете «пиши разговорно» — будет разговорно. С академическим, юридическим, литературным и SEO-стилем — так же.' },
  { page: 'how', file: 'README.md', text: 'чужие фрагменты внутри вашего документа' },
  { page: 'how', file: 'README.md', text: 'Авторский голос в балл не входит' },
  { page: 'rules', file: 'README.md', text: 'ru-text — самостоятельное авторское произведение Арсения Камышева. Правила в нём — то, как автор понимает стандарты русской типографики и редактуры; это понимание сложилось за годы практики и чтения перечисленных источников. Формулировки оригинальные, дословных цитат нет. Сами принципы (правила типографики, нормы грамматики, приёмы редактуры) авторским правом не охраняются: ст. 1259(5) ГК РФ, 17 USC §102(b), Бернская конвенция.' },
  { page: 'rules', file: 'README.md', text: 'Авторы и издатели перечисленных источников этот навык не одобряли и не рецензировали. Ссылки — для удобства читателя. Названия продуктов принадлежат их правообладателям.' },
  { page: 'install', file: 'README.md', text: 'Агент подхватывает навыки при старте сессии' },
  { page: 'en/rules', file: 'README.en.md', text: 'ru-text is an independent work of authorship by Arseniy Kamyshev. The rules in it are how the author understands Russian typography and editorial standards; that understanding formed over years of practice and of reading the sources listed above. All formulations are original; nothing is quoted verbatim.' },
  { page: 'en/rules', file: 'README.en.md', text: 'The authors and publishers of the sources listed have not endorsed or reviewed this skill. The links are for the reader’s convenience. Product names belong to their respective owners.' },
];
