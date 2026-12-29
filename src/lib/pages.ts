// Page map of the site plus /dashboard/, the pause page, and the one place of every name, in both languages. A page has one name: its h1, the link to it in a
// text, the line of the menu and of the footer all take it from title(); nobody types it by hand (tests/pages.test.mjs). Two exceptions, both
// deliberate: the h1 of the home page and of /b2b/. Russian titles write U+00A0 as the escape \u00A0, so the source stays readable and
// the NBSP detector (scripts/check-nbsp.mjs) can see that nobody typed a plain space there.
export type Locale = 'ru' | 'en';

export const PAGES = [
  { slug: 'install', ru: 'Подключить ru-text', en: 'Install ru-text' },
  { slug: 'check', ru: 'Проверьте абзац', en: 'Check a paragraph' },
  { slug: 'connect', ru: 'Подключить сервер ru-text', en: 'Connect the ru-text server' },
  { slug: 'how', ru: 'Как это работает', en: 'How it works' },
  { slug: 'rules', ru: 'Правила русского текста', en: 'Rules for Russian text' },
  { slug: 'ai-text', ru: 'Признаки ИИ-текста', en: 'Tells of AI-written text' },
  { slug: 'russia', ru: 'Какие ИИ работают в\u00A0России', en: 'Which AI works in Russia' },
  { slug: 'law', ru: 'Закон о\u00A0русском языке', en: 'The Russian language law' },
  { slug: 'about', ru: 'О\u00A0проекте', en: 'About' },
  { slug: 'roadmap', ru: 'Дорожная карта', en: 'Roadmap' },
  { slug: 'new', ru: 'Что нового в\u00A0ru-text 3.0', en: 'What is new in ru-text 3.0' },
  { slug: 'changelog', ru: 'Что изменилось', en: 'Changelog' },
  { slug: 'privacy', ru: 'Политика конфиденциальности', en: 'Privacy policy' },
  { slug: 'terms', ru: 'Условия использования', en: 'Terms of use' },
  { slug: 'security', ru: 'Безопасность и\u00A0данные', en: 'Security and data' },
  { slug: 'support', ru: 'Поддержка', en: 'Support' },
  { slug: 'b2b', ru: 'Для компаний', en: 'For companies' },
  { slug: 'dashboard', ru: 'Платный сервис ru-text приостановлен', en: 'The paid ru-text service is paused' },
] as const;

export type Slug = (typeof PAGES)[number]['slug'];

// Pages that stay out of the index and out of sitemap.xml: the paid layer is paused (plan, step 4.2).
// They carry <meta name="robots" content="noindex">, and robots.txt must never close them: a crawler
// that cannot fetch the page cannot read the noindex.
export const NOINDEX: readonly Slug[] = ['dashboard'];

export interface Seo { title: string; description: string }

// The <title> and the description of every indexable page and language. The title is never the h1 and names the site. English texts use
// «AI-written text» where the Russian pages say "признаки ИИ-текста".
export const SEO: Record<Exclude<Slug, 'dashboard'> | 'home', Record<Locale, Seo>> = {
  home: {
    ru: {
      title: 'ru-text: вычитка русского текста в\u00A0ChatGPT, Claude и\u00A0других ИИ',
      description: 'Бесплатный навык вычитки русского текста для ИИ-агентов (MIT). По\u00A0вашей просьбе правит типографику и\u00A0канцелярит и\u00A0находит 17 признаков ИИ-текста; к\u00A0каждой правке\u00A0— правило.',
    },
    en: {
      title: 'ru-text: proofread Russian text in ChatGPT, Claude and others',
      description: 'A free skill (MIT) that proofreads Russian text in AI agents. When you ask, it fixes typography and officialese and finds 17 tells of AI-written text; every edit has a rule.',
    },
  },
  install: {
    ru: {
      title: 'Подключить ru-text к\u00A0ChatGPT, Claude, «Алисе» и\u00A0другим ИИ',
      description: 'Как подключить ru-text: кнопка для ChatGPT и\u00A0Claude, короткие правила для «Алисы» и\u00A0ГигаЧата, одна фраза для Claude Code, Codex и\u00A0Cursor. Бесплатно.',
    },
    en: {
      title: 'Install ru-text in ChatGPT, Claude, Alice and other AI tools',
      description: 'How to install ru-text: a button for ChatGPT and Claude, one sentence for Claude Code, Codex and Cursor, short rules for Alice, GigaChat and other chats. Free.',
    },
  },
  connect: {
    ru: {
      title: 'Сервер ru-text: проверка русского текста без нейросети',
      description: 'Как подключить сервер ru-text к\u00A0Claude, ChatGPT, Codex, Antigravity и\u00A0Grok: кнопка или адрес, без имени и\u00A0почты. 50 проверок в\u00A0сутки бесплатно.',
    },
    en: {
      title: 'The ru-text server: checks Russian text without a model',
      description: 'How to connect the ru-text server to Claude, ChatGPT, Codex, Antigravity and Grok: a button or an address, no name and no email. 50 checks a day are free.',
    },
  },
  how: {
    ru: {
      title: 'Как работает ru-text: что попросить и\u00A0что вернётся',
      description: 'Что попросить у\u00A0ИИ с\u00A0правилами ru-text и\u00A0что он вернёт: вычитка, полная проверка, оценка от\u00A00 до\u00A010. Ответы об\u00A0опечатках, стиле и\u00A0файлах Word.',
    },
    en: {
      title: 'How ru-text works: what to ask for and what comes back',
      description: 'What to ask an AI that has the ru-text rules, and what it returns: a proofread, a full check, a score from 0 to 10. Answers on typos, style and Word files.',
    },
  },
  rules: {
    ru: {
      title: 'Правила русского текста: примеры «было\u00A0— стало»\u00A0— ru-text',
      description: 'Правила русского текста с\u00A0примерами: кавычки и\u00A0тире, канцелярит, грамматика, тексты кнопок, деловые письма, пунктуация. Таблица «не\u00A0так\u00A0— так» и\u00A0источники.',
    },
    en: {
      title: 'Rules for Russian text: before and after — ru-text',
      description: 'Rules for Russian text with examples: quotation marks and dashes, officialese, grammar, button labels, business letters, punctuation. A table of right and wrong, and the sources.',
    },
  },
  'ai-text': {
    ru: {
      title: 'Признаки ИИ-текста: 17 признаков с\u00A0примерами\u00A0— ru-text',
      description: 'Как заметить руку нейросети в\u00A0русском тексте: 17\u00A0признаков, у\u00A0каждого пример, правка и\u00A0случай, когда это не\u00A0признак. Авторства они не\u00A0доказывают.',
    },
    en: {
      title: 'Tells of AI-written Russian text, with examples — ru-text',
      description: 'How to see the hand of an AI in a Russian text: 17 tells, each with an example, an edit and the case where it is not a tell. They do not prove who wrote it.',
    },
  },
  russia: {
    ru: {
      title: 'Какие ИИ работают в\u00A0России: ответы со\u00A0ссылками\u00A0— ru-text',
      description: 'Доступны ли в\u00A0России ChatGPT, Claude, «Алиса», ГигаЧат, DeepSeek, Cursor и\u00A0другие ИИ: по\u00A0каждому\u00A0— правило сервиса и\u00A0ссылка на\u00A0официальную страницу.',
    },
    en: {
      title: 'Which AI works in Russia: answers with links — ru-text',
      description: 'Are ChatGPT, Claude, Alice, GigaChat, DeepSeek, Cursor and other AI services open to people in Russia? The rule of each service and a link to its official page.',
    },
  },
  about: {
    ru: {
      title: 'О\u00A0проекте ru-text: кто делает и\u00A0кто пользуется',
      description: 'Кто собирает и\u00A0ведёт ru-text, правила русского текста для ИИ, кто ими пользуется и\u00A0что останется у\u00A0вас, если проект остановится.',
    },
    en: {
      title: 'About ru-text: who makes it and who uses it',
      description: 'Who makes ru-text, the rules for Russian text that you give to an AI, who uses them, and what stays with you if the project stops.',
    },
  },
  roadmap: {
    ru: {
      title: 'Дорожная карта ru-text: что работает и\u00A0что появится',
      description: 'Что навык вычитки русского текста умеет сейчас и\u00A0что появится в\u00A0следующих версиях.',
    },
    en: {
      title: 'Where ru-text is going: the roadmap',
      description: 'What the ru-text skill for proofreading Russian text does today and what the next releases will bring.',
    },
  },
  new: {
    ru: {
      title: 'ru-text 3.0: что нового в\u00A0вычитке и\u00A0что будет дальше',
      description: 'Шесть перемен в\u00A0ru-text от\u00A0версии 2.0 до\u00A03.0 на\u00A0примерах «было\u00A0— стало»: штампы нейросети, живая речь, правка по\u00A0слову «вычитай», сервер. И\u00A0что будет дальше.',
    },
    en: {
      title: 'ru-text 3.0: what has changed and what comes next',
      description: 'Six changes in ru-text from release 2.0 to 3.0, each before and after: tells of AI-written text, natural speech, an edit on request, a server. And what comes next.',
    },
  },
  changelog: {
    ru: {
      title: 'Что изменилось в\u00A0ru-text: выпуски с\u00A0датами',
      description: 'Что нового в\u00A0правилах ru-text: выпуски с\u00A0датами и\u00A0пометка, где правки остались прежними. Полные записи\u00A0— в\u00A0CHANGELOG.md на\u00A0GitHub.',
    },
    en: {
      title: 'ru-text changelog: what changed in each release',
      description: 'What is new in the ru-text rules: the releases with their dates, and a mark where the edits stayed the same. The full notes are in CHANGELOG.md on GitHub.',
    },
  },
  privacy: {
    ru: {
      title: 'Политика конфиденциальности\u00A0— ru-text',
      description: 'У\u00A0навыка ru-text нет сервера, учётных записей и\u00A0аналитики, через него издатель не\u00A0получает ваших данных. Что считает сайт, что отправляет проверка абзаца и\u00A0как отказаться.',
    },
    en: {
      title: 'Privacy policy — ru-text',
      description: 'The ru-text skill has no server, accounts or analytics, and through it the publisher receives none of your data. What the site counts, what the check sends and how to refuse.',
    },
  },
  terms: {
    ru: {
      title: 'Условия использования\u00A0— ru-text',
      description: 'Условия использования ru-text: лицензия MIT, отсутствие гарантий, что происходит с\u00A0вашим текстом и\u00A0как устроена интеллектуальная собственность.',
    },
    en: {
      title: 'Terms of use — ru-text',
      description: 'The terms of using ru-text: the MIT licence, no warranty, what happens to your text and how the rules relate to their sources.',
    },
  },
  security: {
    ru: {
      title: 'Безопасность и\u00A0данные: куда уходит ваш текст\u00A0— ru-text',
      description: 'Куда уходит ваш текст и\u00A0что правилам ru-text разрешено на\u00A0вашем компьютере. Как приватно сообщить об\u00A0уязвимости: форма GitHub или почта security@ru-text.org.',
    },
    en: {
      title: 'Security and data: where your text goes — ru-text',
      description: 'Where your text goes and what the ru-text rules may do on your computer. How to report a vulnerability in private: a GitHub form or security@ru-text.org.',
    },
  },
  support: {
    ru: {
      title: 'Поддержка ru-text: куда написать',
      description: 'Куда писать про\u00A0ru-text: вопросы, неверное правило, новое правило, уязвимость и\u00A0всё остальное. Проект ведёт один человек.',
    },
    en: {
      title: 'ru-text support: where to write',
      description: 'Where to write about ru-text: questions, a wrong rule, a new rule, a vulnerability and anything else. One person maintains the project.',
    },
  },
  check: {
    ru: {
      title: 'Проверить русский текст онлайн без\u00A0установки | ru-text',
      description: 'Вставьте абзац до\u00A01\u00A0500 знаков: программа исправит кавычки, тире и\u00A0пробелы и\u00A0покажет канцелярит. Без установки и\u00A0регистрации. Текст не\u00A0сохраняется.',
    },
    en: {
      title: 'Check a paragraph of Russian text online | ru-text',
      description: 'Paste a Russian paragraph of up to 1,500 characters: the program mends quotes, dashes and spaces and points at officialese. No installation, no account. The text is not kept.',
    },
  },
  law: {
    ru: {
      title: 'Закон о\u00A0русском языке: вывески, сайты, реклама | ru-text',
      description: 'Что должно быть по-русски на\u00A0вывеске, сайте и\u00A0в\u00A0рекламе: примеры, штрафы для ИП и\u00A0малой компании, какие заимствования есть в\u00A0словаре. Со\u00A0ссылками на\u00A0закон.',
    },
    en: {
      title: 'Russian language law: signs, websites, advertising | ru-text',
      description: 'What must be in Russian on a sign, a website and in an advertisement in Russia: examples, fines, which borrowings may stay. With links to the law itself.',
    },
  },
  b2b: {
    ru: {
      title: 'ru-text для\u00A0компаний: настройка под ваш стиль, лицензия, цены',
      description: 'Автор ru-text настроит правила под стиль вашей команды: консультация, настройка, обучение. Цены, сроки, состав работ и\u00A0лицензия для своего продукта.',
    },
    en: {
      title: 'ru-text for companies: setup for your style, licence, prices',
      description: 'The author of ru-text will set the rules up for the style of your team: consultation, setup, training. Prices, terms, what is included, and a licence for your own product.',
    },
  },
};

/** Open Graph image of every page: the light card, 1200 x 628 (public/og/). The card is in Russian. */
export const OG = {
  ogImage: 'og/og-light-1200x628.png',
  ogImageAlt: { ru: 'ru-text: навык вычитки русского текста для ИИ-агентов', en: 'ru-text: a Russian proofreading skill for AI agents' },
} as const;

/** The thought of the site. It ends every page: beside the button «Подключить ru-text», or in the footer where a page ends with something else. */
export const THOUGHT: Record<Locale, string> = {
  ru: 'С\u00A0правилами ru-text ваш ИИ поправит русский текст и\u00A0объяснит каждую правку.',
  en: 'With the ru-text rules your AI will correct Russian text and explain every edit.',
};

/** The two links of the header: what I get, and why my text was changed.
 * The installation is not among them: it is the button that closes the header. */
export const NAV: readonly Slug[] = ['how', 'rules'];
/** The rest of the sections, behind the menu of the header; under 1024 px the two links stand before them. */
export const MENU: readonly Slug[] = ['check', 'connect', 'russia', 'law', 'b2b', 'about', 'roadmap'];
/** The footer: every page of the site, in four named groups; the two legal papers stand on the last line, beside the publisher. */
export const FOOTER: readonly { id: string; ru: string; en: string; links: readonly Slug[] }[] = [
  { id: 'start', ru: 'Начать', en: 'Start', links: ['install', 'check', 'connect', 'russia', 'support'] },
  { id: 'learn', ru: 'Разобраться', en: 'Learn', links: ['how', 'rules', 'ai-text', 'law'] },
  { id: 'project', ru: 'Проект', en: 'Project', links: ['about', 'new', 'roadmap', 'changelog'] },
  { id: 'companies', ru: 'Для компаний', en: 'For companies', links: ['b2b', 'security'] },
];
/** The footer calls /b2b/ by what one does there, */
export const ORDER: Record<Locale, string> = { ru: 'Заказать интеграцию', en: 'Request an integration' };
/** and /new/ by a short name: four columns of whole names have to stand on one line. */
export const NEWS: Record<Locale, string> = { ru: 'Что нового в\u00A03.0', en: 'What is new in 3.0' };
export const inFooter = (slug: Slug, locale: Locale): string => (slug === 'b2b' ? ORDER[locale] : slug === 'new' ? NEWS[locale] : title(slug, locale));
export const LEGAL: readonly Slug[] = ['terms', 'privacy'];

export const PUBLISHER = {
  ru: 'ИП Камышев Арсений Сергеевич',
  en: 'Individual Entrepreneur Arseniy Sergeevich Kamyshev',
} as const;

export function title(slug: Slug, locale: Locale): string {
  const page = PAGES.find((p) => p.slug === slug);
  if (!page) throw new Error(`unknown page ${slug}`);
  return page[locale];
}
