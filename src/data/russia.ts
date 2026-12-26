// What /russia/ says: the answer of each platform about access from Russia, in one line, with the official page and the day it was opened.
// `RUSSIA_APPROVED: false` waits for the author's word: the page carries a mark and a release build stops (src/lib/pending.ts).
// The build also stops when a day is older than 30 days and when a page names a way around a block (src/lib/russia.ts).
// To check again: open every page of every row, correct the line and its quote if the page says something else, then change the day of the row.
import type { INSTALL_ANCHORS } from '../lib/anchors.ts';
import type { Pending } from '../lib/pending.ts';

export const RUSSIA_APPROVED = true as boolean;
export const russiaPending = (approved: boolean = RUSSIA_APPROVED): Pending[] =>
  (approved ? [] : [{ id: 'russia', what: 'страница «Какие ИИ работают в России»', waits: 'показ автору' }]);

export interface Row {
  name: string;
  /** The platforms of /install/ this row answers for. */
  covers: readonly (typeof INSTALL_ANCHORS)[number][];
  /** 'works': the source names Russia or all countries of the world. 'no-ban': its terms hold no explicit ban. No mark: a rule about countries applies. */
  mark?: 'works' | 'no-ban';
  says: string;
  /** The words of the source the line and the mark rest on, verbatim; `url` is one of `pages`. */
  proof: { url: string; quote: string };
  pages: readonly { url: string; text: string }[];
  /** The day the pages were opened, ISO. */
  on: string;
}

export const MARKS = { works: 'Работает в\u00A0России', 'no-ban': 'Явного запрета нет' } as const;
/** What follows a mark on the line above its table. */
export const LEGENDS = {
  works: '\u00A0— так пишет сам сервис: в\u00A0условиях, в\u00A0справке или на\u00A0своём сайте.',
  'no-ban': ', но\u00A0это ещё не\u00A0разрешение. Пометка «Явного запрета нет» стоит не\u00A0везде: в\u00A0строках без неё правило сервиса касается и\u00A0России. Оно описано там\u00A0же.',
} as const;
export const LEAD = 'ru-text\u00A0— правила русского текста для ИИ, который у\u00A0вас уже есть. Заработают ли они в\u00A0России, зависит от\u00A0самого ИИ.';

const ON = '2026-12-25';
const page = (url: string, text: string) => ({ url, text });
const row = (name: string, mark: Row['mark'], says: string, quote: string, pages: Row['pages'], covers: Row['covers'] = []): Row =>
  ({ name, covers, mark, says, proof: { url: pages[0].url, quote }, pages, on: ON });

/** Foreign platforms: first those with no explicit ban, then those with a rule about countries; ChatGPT and Claude lead the second group. In each
 * group the name most readers know goes first, and rows that say the same stand together. */
export const PLATFORMS: readonly Row[] = [
  row('DeepSeek', 'no-ban', 'Россия не\u00A0названа. Условия исключают страны под всеобъемлющими санкциями, а\u00A0какие именно, не\u00A0сказано.',
    'to or within any country subject to comprehensive sanctions under Export Control and Sanctions Laws',
    [page('https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html', 'Условия, раздел о\u00A0санкциях')]),
  row('Cursor (теперь Grok\u00A0Build)', 'no-ban', 'Россия не\u00A0названа. Условия исключают страны под эмбарго США, а\u00A0какие именно, не\u00A0сказано. Если модель закрыта в\u00A0вашем регионе, остальные работают.',
    'The Service may not be used in or for the benefit of, or exported or re-exported to (a) any U.S. embargoed country or territory',
    [page('https://cursor.com/terms-of-service', 'Условия, п.\u00A017.5'), page('https://docs.grok.com/build/agents-window/help/security-and-privacy/regions', 'Регионы и\u00A0модели')], ['cursor']),
  row('Windsurf (Devin Desktop)', 'no-ban', 'Россия не\u00A0названа. Условия исключают тех, кто находится в\u00A0странах под эмбарго США, и\u00A0граждан этих стран, а\u00A0каких именно, не\u00A0сказано.',
    'located in (or a national of) a country that is subject to a U.S. government embargo',
    [page('https://cognition.com/legal/platform-terms-of-service', 'Условия, п.\u00A012.10')], ['windsurf']),
  row('OpenClaw', 'no-ban', 'О\u00A0странах в\u00A0условиях ничего нет. Код программы открыт, она работает на\u00A0вашем компьютере. Модель подключаете сами, у\u00A0её\u00A0поставщика свои условия.',
    'You install it and run it yourself',
    [page('https://openclaw.ai/terms', 'Условия')], ['openclaw']),
  row('Continue.dev', 'no-ban', 'О\u00A0странах ничего не\u00A0сказано. Проект больше не\u00A0развивают: его купил Cursor.',
    'The continuedev/continue repository is no longer actively maintained and is read-only for all users.',
    [page('https://github.com/continuedev/continue', 'Проект на\u00A0GitHub'), page('https://continue.dev/', 'Сайт')], ['continue']),
  row('ChatGPT и\u00A0Codex', undefined, 'Работает в\u00A0странах из\u00A0списка, России в\u00A0нём нет. За\u00A0доступ из\u00A0страны вне списка аккаунт могут заблокировать.',
    'Accessing or offering access to our services outside of the countries and territories listed below may result in your account being blocked or suspended.',
    [page('https://help.openai.com/en/articles/7947663-chatgpt-and-openai-api-supported-countries-and-territories', 'Список стран')], ['chatgpt']),
  row('Claude: сайт, приложение и\u00A0Claude\u00A0Code', undefined, 'Работает в\u00A0странах из\u00A0списка, России в\u00A0нём нет. Правило касается и\u00A0российских компаний, и\u00A0их\u00A0сотрудников. Аккаунт, созданный в\u00A0стране вне списка, могут закрыть.',
    'are available only in the countries and regions listed below.',
    [page('https://www.anthropic.com/legal/supported-regions', 'Список стран'), page('https://support.claude.com/en/articles/8241253-safeguards-warnings-and-appeals', 'Предупреждения и\u00A0апелляции')], ['claude-code', 'claude-ai']),
  row('Google Antigravity', undefined, 'Пока работает только в\u00A0странах из\u00A0списка, России в\u00A0нём нет.',
    'If you’re not in one of these countries or territories, you can’t use Google Antigravity at this time',
    [page('https://antigravity.google/docs/faq/', 'Вопросы и\u00A0ответы')], ['antigravity']),
  row('Gemini CLI', undefined, 'Ключ Gemini API дают в\u00A0странах из\u00A0списка, России в\u00A0нём нет. С\u00A018\u00A0июня\u00A02026\u00A0года программа не\u00A0обслуживает личные аккаунты, компаний с\u00A0лицензией это не\u00A0касается.',
    'The Gemini API and Google AI Studio are available in the following countries and territories.',
    [page('https://aistudio.google.com/docs/available-regions', 'Список стран'), page('https://developers.googleblog.com/en/an-important-update-transitioning-gemini-cli-to-antigravity-cli/', 'Объявление о\u00A0программе')], ['gemini']),
  row('JetBrains Junie', undefined, 'JetBrains\u00A0AI работает в\u00A0странах из\u00A0списка, России в\u00A0нём нет.',
    'usage of the service is only permitted in the following locations',
    [page('https://www.jetbrains.com/legal/docs/terms/jetbrains-ai/service-territory/', 'Список стран')], ['junie']),
  row('Cline', undefined, 'Россия не\u00A0названа, но условия исключают жителей и\u00A0граждан стран, против которых действуют санкции США.',
    'national or resident of, or a segment of the government of, any country or territory for which the United States maintains trade or economic sanctions or embargoes',
    [page('https://cline.bot/tos', 'Условия, п.\u00A017')], ['cline']),
  row('GitHub Copilot', undefined, 'GitHub включает Россию в\u00A0число стран, куда Copilot нельзя продавать и\u00A0передавать без разрешения по\u00A0правилам экспорта США.',
    'These destinations currently include Cuba, Iran, North Korea, Russia',
    [page('https://docs.github.com/en/site-policy/other-site-policies/github-and-trade-controls', 'Торговые ограничения')], ['copilot']),
  row('Notion', undefined, 'С\u00A09\u00A0сентября 2024\u00A0года сервисом нельзя пользоваться, находясь в\u00A0России.',
    'Notion is no longer available to people located in Russia because of U.S. government sanctions.',
    [page('https://www.notion.com/help/restrictions-for-customers-based-in-russia', 'Ограничения для России')], ['notion']),
];

/** Russian services: no foreign account is needed. What a skill is, and that the last three take one, is said once, over the table (src/pages/russia.astro):
 * a row answers about access, and adds only what is true of its service alone. */
export const LOCAL: readonly Row[] = [
  row('ГигаЧат', 'works', 'В\u00A0России работает без ограничений, пишет сам сервис. Нужны подключение из\u00A0России и\u00A0номер телефона любого российского оператора.',
    'На территории Российской Федерации ГигаЧат работает без ограничений.',
    [page('https://giga.chat/help/articles/faq', 'Вопросы и\u00A0ответы'), page('https://giga.chat/help/articles/how-to-start-work-with-gigachat', 'Как начать')]),
  row('«Алиса»', 'works', 'Лицензия разрешает пользоваться приложением во\u00A0всех странах. Вход через Яндекс\u00A0ID. Часть возможностей может зависеть от\u00A0региона. Тексты из\u00A0бесплатной версии\u00A0— только для личных целей.',
    'на территории всех стран мира, без взимания дополнительной платы',
    [page('https://yandex.ru/legal/aliceapp/ru/', 'Лицензия, п.\u00A03.1'), page('https://yandex.ru/legal/alice_chat/ru/', 'Условия чата, п.\u00A02.5 и\u00A03.1')]),
  row('GigaCode', 'works', 'Соглашение даёт право пользоваться GigaCode в\u00A0России\u00A0— пока до\u00A031\u00A0декабря\u00A02027\u00A0года.',
    'на территории Российской Федерации способами, описанными в Соглашении, на срок до 31 декабря 2027 года',
    [page('https://gitverse.ru/files/polzovatelskoe-soglashenie.pdf', 'Соглашение о\u00A0GigaCode, п.\u00A02.2'), page('https://gitverse.ru/docs/ai/ai-assistant-gigacode/gigacode-cli/skills/', 'Справка о\u00A0навыках')]),
  row('SourceCraft', 'works', 'Условия разрешают пользоваться плагином SourceCraft, дополнением к\u00A0редактору кода, во\u00A0всех странах. Навыки плагин читает в\u00A0Visual\u00A0Studio\u00A0Code.',
    'на территории всех стран мира',
    [page('https://yandex.ru/legal/cloud_terms_code_assistant/ru/', 'Условия, п.\u00A03.2'), page('https://sourcecraft.dev/portal/docs/ru/code-assistant/operations/agent/skills', 'Справка о\u00A0навыках')]),
  row('Битрикс24', 'works', 'Сервис пишет, что его ИИ-агент работает в\u00A0российском контуре, а\u00A0данные остаются в\u00A0России. Навыки принимает программа «Коворк».',
    'Работает в российском контуре',
    [page('https://cowork.bitrix24.ru/', 'О\u00A0программе'), page('https://helpdesk.bitrix24.ru/open/29126004/', 'Справка о\u00A0навыках')]),
];
