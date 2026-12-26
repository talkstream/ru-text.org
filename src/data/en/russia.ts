// The answers of src/data/russia.ts in English. A row is found by the address of its first page, so the two languages say the same of one service;
// the marks, the days and the addresses are taken from there. A Russian service is followed by a word on what it is.
import type { MARKS } from '../russia.ts';

export const MARKS_EN: Record<keyof typeof MARKS, string> = { works: 'Works in Russia', 'no-ban': 'No explicit ban' };
export const LEGENDS_EN: Record<keyof typeof MARKS, string> = {
  works: ': the service says so itself, in its terms, in its help or on its site.',
  'no-ban': ', but this is not yet permission. Where there is no mark, the service’s rule applies to Russia too, and its row says what the rule is.',
};
export const LEAD_EN = 'ru-text is a set of rules for Russian text that you give to the AI you already have. Below: which AI services are open to people in Russia, and where each one says so.';

export interface RowEn { name: string; says: string; pages: readonly string[] }
export const RUSSIA_EN: Readonly<Record<string, RowEn>> = {
  'https://openclaw.ai/terms': { name: 'OpenClaw', pages: ['Terms'],
    says: 'The terms say nothing about countries. The code of the program is open, and it runs on your own computer. You connect the model yourself, and its provider has terms of its own.' },
  'https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html': { name: 'DeepSeek', pages: ['Terms, the section on sanctions'],
    says: 'Russia is not named. The terms exclude countries under comprehensive sanctions and do not say which ones.' },
  'https://cursor.com/terms-of-service': { name: 'Cursor (now Grok\u00A0Build)', pages: ['Terms, clause 17.5', 'Regions and models'],
    says: 'Russia is not named. The terms exclude countries under a US embargo and do not say which ones. If one model is closed in your region, the others still work.' },
  'https://cognition.com/legal/platform-terms-of-service': { name: 'Windsurf (Devin Desktop)', pages: ['Terms, clause 12.10'],
    says: 'Russia is not named. The terms exclude anyone who is in a country under a US embargo and the nationals of such countries, and do not say which ones.' },
  'https://github.com/continuedev/continue': { name: 'Continue.dev', pages: ['The project on GitHub', 'The site'],
    says: 'Nothing is said about countries. The project is no longer being developed: Cursor has bought it.' },
  'https://help.openai.com/en/articles/7947663-chatgpt-and-openai-api-supported-countries-and-territories': { name: 'ChatGPT and Codex', pages: ['List of countries'],
    says: 'Available in the countries on its list; Russia is not among them. An account may be blocked for access from a country that is not on the list.' },
  'https://www.anthropic.com/legal/supported-regions': { name: 'Claude: the site, the app and Claude\u00A0Code', pages: ['List of countries', 'Warnings and appeals'],
    says: 'Available in the countries on its list; Russia is not among them. The rule covers Russian companies and their employees as well. An account created in a country that is not on the list may be closed.' },
  'https://antigravity.google/docs/faq/': { name: 'Google Antigravity', pages: ['Questions and answers'],
    says: 'For now it is available only in the countries on its list; Russia is not among them.' },
  'https://aistudio.google.com/docs/available-regions': { name: 'Gemini CLI', pages: ['List of countries', 'Announcement about the program'],
    says: 'Gemini API keys are given in the countries on its list; Russia is not among them. Since 18\u00A0June 2026 the program has not served personal accounts; companies with a licence are not affected.' },
  'https://www.jetbrains.com/legal/docs/terms/jetbrains-ai/service-territory/': { name: 'JetBrains Junie', pages: ['List of places'],
    says: 'JetBrains\u00A0AI is available in the countries on its list; Russia is not among them.' },
  'https://cline.bot/tos': { name: 'Cline', pages: ['Terms, clause 17'],
    says: 'Russia is not named, but the terms exclude residents and nationals of countries that are under US sanctions.' },
  'https://docs.github.com/en/site-policy/other-site-policies/github-and-trade-controls': { name: 'GitHub Copilot', pages: ['Trade controls'],
    says: 'GitHub counts Russia among the countries where Copilot may not be sold or transferred without a permit under US export rules.' },
  'https://www.notion.com/help/restrictions-for-customers-based-in-russia': { name: 'Notion', pages: ['Restrictions for Russia'],
    says: 'Since 9\u00A0September 2024 the service has been closed to anyone located in Russia.' },
  'https://giga.chat/help/articles/faq': { name: 'GigaChat (Sber’s chat assistant)', pages: ['Questions and answers', 'How to start'],
    says: 'Works in Russia without restrictions, the service says. It needs a connection from Russia and a phone number from any Russian operator.' },
  'https://yandex.ru/legal/aliceapp/ru/': { name: 'Alice (Yandex’s chat assistant)', pages: ['Licence, clause 3.1', 'Terms of the chat, clauses 2.5 and 3.1'],
    says: 'The licence allows the app to be used in every country. You sign in with a Yandex\u00A0ID. Some features may depend on the region. Texts from the free version are for personal purposes; for work you need the “Alice\u00A0Plus” subscription.' },
  'https://gitverse.ru/files/polzovatelskoe-soglashenie.pdf': { name: 'GigaCode (coding assistant)', pages: ['The GigaCode agreement, clause 2.2', 'Help on skills'],
    says: 'The agreement gives the right to use GigaCode in Russia, for now until 31\u00A0December 2027. GigaCode reads skills of the same format as ru-text.' },
  'https://yandex.ru/legal/cloud_terms_code_assistant/ru/': { name: 'SourceCraft (coding assistant)', pages: ['Terms, clause 3.2', 'Help on skills'],
    says: 'The terms allow the SourceCraft plugin, an add-on for a code editor, to be used in every country. In Visual\u00A0Studio\u00A0Code the plugin reads skills of the same format as ru-text.' },
  'https://cowork.bitrix24.ru/': { name: 'Bitrix24 (workspace for teams)', pages: ['About the program', 'Help on skills'],
    says: 'The service writes that its AI agent runs on infrastructure in Russia and the data stays in Russia. Its “Cowork” program takes skills in the same format as ru-text.' },
};
