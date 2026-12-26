// The terms of every platform of /install/ (src/data/install-checks.ts) in English. What ran, the sources and the day are taken from there.
import type { INSTALL_ANCHORS } from '../../lib/anchors.ts';

const FREE = 'ru-text is free; the program itself may be paid.';

export const CHECKS_EN: Record<(typeof INSTALL_ANCHORS)[number], { terms: string; note?: string; named?: string }> = {
  'claude-code': { terms: 'You need access to Claude Code: a Claude subscription or an API key.' },
  'claude-ai': { terms: 'Skills work on every plan, the free one included. “Code execution and file creation” has to be on (in the new settings it is called “Create and edit files”): “Settings”, then “Capabilities”. On the Team and Enterprise plans the owner of the organisation decides whether members may add skills of their own.' },
  chatgpt: { terms: 'The directory of plugins is open on every ChatGPT plan. Whether a given plugin can be installed depends on the plan, the region and the settings of the workspace; OpenAI gives no list of regions.' },
  cursor: { terms: FREE },
  copilot: { terms: FREE },
  gemini: { terms: 'Since 18\u00A0June 2026 Gemini CLI has not served personal accounts: free, AI\u00A0Pro and Ultra. You need a company licence or a paid API key; to everyone else Google offers Antigravity.' },
  antigravity: { terms: FREE },
  windsurf: { terms: FREE },
  continue: { terms: `${FREE} Continue.dev is no longer being developed: Cursor has bought it.`, named: 'an issue on GitHub' },
  cline: { terms: FREE },
  junie: { terms: FREE },
  openclaw: { terms: FREE, note: 'The ClawHub catalogue has version 2.12.2.' },
  notion: { terms: 'Notion\u00A0AI is part of the Business and Enterprise plans. On Free and Plus, Notion gives a small number of trial responses. The way through Claude Code works on any Notion plan.' },
};
