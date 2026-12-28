// /connect/: how each program takes the server, by its own help pages, all read on one day. ⚠ A program stands here only when our entrance lets it in
// (OPEN_CLIENTS of auth.ru-text.org). `live` is the day a live sign-in has been through; null is a way told by the help of the program alone.
export const SERVER = 'https://mcp.ru-text.org/mcp';
export const READ_ON = '2026-12-27';

/** Opens the window «Add custom connector» with the name and the address already in it (claude.com/docs/connectors/building/directory-vs-custom). */
export const CLAUDE_ADD = `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=ru-text&connectorUrl=${encodeURIComponent(SERVER)}`;

export const COMMANDS = {
  claudeCode: [`claude mcp add --transport http --scope user ru-text ${SERVER}`, 'claude mcp login ru-text'],
  claudeCodeOff: ['claude mcp logout ru-text', 'claude mcp remove ru-text'],
  // The sign-in starts by itself after `add` (Codex CLI 0.179.0, tried on 27.12.2026).
  codex: [`codex mcp add ru-text --url ${SERVER}`],
  codexOff: ['codex mcp logout ru-text', 'codex mcp remove ru-text'],
  antigravity: [`agy mcp add ru-text ${SERVER}`],
} as const;

export interface Connect {
  readonly id: 'claude' | 'claude-code' | 'chatgpt' | 'codex' | 'antigravity' | 'grok';
  readonly sources: readonly string[];
  readonly live: string | null;
}
export const CONNECT: Record<Connect['id'], Connect> = {
  claude: {
    id: 'claude',
    sources: [
      'https://claude.com/docs/connectors/custom/add-unlisted',
      'https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp',
    ],
    live: '2026-12-28',
  },
  'claude-code': { id: 'claude-code', sources: ['https://code.claude.com/docs/en/mcp'], live: '2026-12-27' },
  chatgpt: {
    id: 'chatgpt',
    sources: [
      'https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt',
      'https://developers.openai.com/api/docs/guides/custom-mcp-server',
    ],
    live: null,
  },
  codex: { id: 'codex', sources: ['https://learn.chatgpt.com/docs/extend/mcp'], live: '2026-12-27' },
  antigravity: { id: 'antigravity', sources: ['https://antigravity.google/docs/mcp/'], live: '2026-12-27' },
  grok: {
    id: 'grok',
    sources: ['https://docs.grok.com/grok/connectors', 'https://docs.grok.com/grok-bot/computer-and-apps'],
    live: null,
  },
};
