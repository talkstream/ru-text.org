// What /install/ says of every platform beside its steps: the terms, the source, and where the installation ran. A record with `ran` is one whose
// command was executed and ended with 0; it says «Ставится в …», and «Работает в …» only where the skill has answered as well. The others are read in the documentation of the platform, and the page
// gives its address and the day; tests/install-checks.test.mjs holds both. The runs of 25.12.2026 were made in empty home folders on macOS with
// no account signed in: 2.12.2 went into Claude Code, Codex CLI, Gemini CLI (with --consent, or it waits for a person) and Antigravity CLI.
// The request of step 3 was run four times the same day in Claude Code on Claude Sonnet 5.6: R21 was named in all four; ChatGPT and claude.ai
// were not tried. The reader is told what works and where that is written, never how we looked for it.
import type { INSTALL_ANCHORS } from '../lib/anchors.ts';
import { COMMANDS } from '../lib/install-facts.ts';

/** The release the runs installed; the pinned commands name its tag. */
export const RELEASE = '3.0.0';
export const CHECKED_ON = '2026-12-25';
/** What `claude plugin details ru-text` counts for that release with empty settings, in tokens: the three skills before a call, what «вычитай» adds,
 * what a full check adds; the reference files come on top (fullCheckTokens of src/lib/plugin-facts.ts). /install/ and /how/ both say it. */
export const TOKENS = { before: '300', call: '930', full: '3\u202F500' } as const;

export interface Check {
  /** The program and its version the installation ran in, with exit code 0. None: read in the documentation, not run by us. */
  ran?: string;
  /** The skill also answered there: the request of step 3 came back with the number of the rule. */
  answered?: true;
  /** A fact of the platform a reader needs beside the source. */
  note?: string;
  /** Tariff and limits, said before the first step. */
  terms: string;
  sources: readonly string[];
  /** The words of the link when the host alone does not say what the source is. */
  named?: string;
}

const FREE = 'ru-text бесплатный; сама программа может быть платной.';

export const CHECKS: Record<(typeof INSTALL_ANCHORS)[number], Check> = {
  'claude-code': {
    ran: 'Claude Code 2.1.358',
    answered: true,
    terms: 'Нужен доступ к\u00A0Claude Code: подписка Claude или ключ API.',
    sources: ['https://code.claude.com/docs/en/plugins/install'],
  },
  'claude-ai': {
    terms: 'Навыки работают на\u00A0всех тарифах, включая бесплатный. Нужно включить «Code execution and file creation» (в\u00A0новых настройках\u00A0— «Create and edit files»): в\u00A0«Settings», раздел «Capabilities». На\u00A0тарифах Team и\u00A0Enterprise добавлять свои навыки разрешает владелец организации.',
    sources: ['https://claude.com/docs/plugins/overview', 'https://support.claude.com/en/articles/12512180-use-skills-in-claude'],
  },
  chatgpt: {
    ran: 'Codex CLI 0.179.0',
    terms: 'Каталог плагинов открыт на\u00A0всех тарифах ChatGPT. Можно ли поставить конкретный плагин, зависит от\u00A0тарифа, региона и\u00A0настроек рабочей области; списка регионов OpenAI не\u00A0даёт.',
    sources: ['https://help.openai.com/en-us/articles/20001256-plugins-in-chatgpt', 'https://learn.chatgpt.com/docs/plugins'],
  },
  cursor: { terms: FREE, sources: ['https://docs.grok.com/build/agents-window/skills.md'] },
  copilot: { terms: FREE, sources: ['https://docs.github.com/en/copilot/concepts/customizations/agent-skills'] },
  gemini: {
    ran: 'Gemini CLI 0.74.1',
    terms: 'С\u00A018\u00A0июня 2026\u00A0года Gemini CLI не\u00A0обслуживает личные аккаунты: бесплатный, AI\u00A0Pro и\u00A0Ultra. Нужна лицензия компании или платный ключ API; остальным Google предлагает Antigravity.',
    sources: ['https://developers.googleblog.com/en/an-important-update-transitioning-gemini-cli-to-antigravity-cli/', 'https://geminicli.com/docs/extensions/'],
  },
  antigravity: {
    ran: 'Antigravity CLI 1.6.4',
    terms: FREE, sources: ['https://antigravity.google/docs/skills'],
  },
  windsurf: { terms: FREE, sources: ['https://docs.devin.ai/desktop/devin-local/customizations.md'] },
  continue: { terms: `${FREE} Continue.dev больше не\u00A0развивают: его купил Cursor.`, sources: ['https://github.com/continuedev/continue/issues/11758'], named: 'задача на\u00A0GitHub' },
  cline: { terms: FREE, sources: ['https://docs.cline.bot/customization/skills.md'] },
  junie: { terms: FREE, sources: ['https://junie.jetbrains.com/docs/agent-skills.html'] },
  openclaw: {
    note: 'В\u00A0каталоге ClawHub\u00A0— версия 2.12.2.', // clawhub inspect, the same day
    terms: FREE, sources: ['https://docs.openclaw.ai/cli/skills.md'],
  },
  notion: {
    terms: 'Notion AI входит в\u00A0тарифы Business и\u00A0Enterprise. На\u00A0Free и\u00A0Plus Notion даёт небольшое число пробных ответов. Путь через Claude Code работает на\u00A0любом тарифе Notion.',
    sources: ['https://www.notion.com/help/create-and-manage-skills', 'https://www.notion.com/help/notion-ai-faqs', 'https://developers.notion.com/guides/mcp/get-started-with-mcp'],
  },
};

/** Commands that were not executed, each with the reason; every other command of the page ran and returned 0. */
export const NOT_RUN: Partial<Record<keyof typeof COMMANDS, string>> = {
  claudeSession: 'набирается внутри сессии, а\u00A0для неё нужен вход; те\u00A0же действия прогнаны из\u00A0терминала',
  openclaw: 'OpenClaw на\u00A0машине нет',
  openclawUpdate: 'OpenClaw на\u00A0машине нет',
};
/** Ran with a key the page does not print: the plain command asks its questions and waits for a person. */
export const ASKS: Partial<Record<keyof typeof COMMANDS, string>> = { gemini: '--consent', skills: '-y' };
