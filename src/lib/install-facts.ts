// Commands and addresses that /install/ prints. Each string is looked up in INSTALL.md of the plugin
// repository by tests/install-facts.test.mjs: a command that the guide no longer carries fails the test.
export const COMMANDS = {
  claudeTerminal: ['claude plugin marketplace add talkstream/ru-text', 'claude plugin install ru-text@ru-text'],
  claudeSession: ['/plugin marketplace add talkstream/ru-text', '/plugin install ru-text@ru-text'],
  claudeUpdate: ['claude plugin marketplace update ru-text', 'claude plugin update ru-text@ru-text'],
  claudePin: ['claude plugin marketplace add talkstream/ru-text#v3.1.0', 'claude plugin install ru-text@ru-text'],
  claudeTeam: ['claude plugin marketplace add talkstream/ru-text --scope project', 'claude plugin install ru-text@ru-text --scope project'],
  codex: ['codex plugin marketplace add talkstream/ru-text', 'codex plugin add ru-text@ru-text'],
  codexPin: ['codex plugin marketplace add talkstream/ru-text --ref v3.1.0', 'codex plugin add ru-text@ru-text'],
  codexUpdate: ['codex plugin marketplace upgrade'],
  antigravity: ['agy plugin install https://github.com/talkstream/ru-text'],
  gemini: ['gemini extensions install https://github.com/talkstream/ru-text'],
  geminiUpdate: ['gemini extensions update ru-text'],
  openclaw: ['openclaw skills install @talkstream/ru-text'],
  openclawUpdate: ['openclaw skills update @talkstream/ru-text'],
  skills: ['npx skills add talkstream/ru-text'],
  skillsUpdate: ['npx skills add talkstream/ru-text -y', 'npx skills add talkstream/ru-text -y -g'],
  skillsPin: ['npx skills add talkstream/ru-text#v3.1.0 -y'],
  skillsbd: ['npx skillsbd add talkstream/ru-text/ru-text'],
  copy: ['git clone https://github.com/talkstream/ru-text.git', 'mkdir -p ~/.agents/skills', 'cp -r ru-text/skills/ru-text ~/.agents/skills/ru-text'],
  copyUpdate: ['git -C ru-text pull', 'rsync -a --delete ru-text/skills/ru-text/ ~/.agents/skills/ru-text/'],
  findCopies: ["find ~ -name SKILL.md -path '*ru-text*' -not -path '*/node_modules/*' 2>/dev/null"],
} as const;

/** The folder that six programs read (INSTALL.md, «Общий каталог»); the commands of `copy` put the skill there. */
export const SHARED = '~/.agents/skills';
/** The commands of `copy` for a program that reads a folder of its own: the same three lines with that folder in the place of the shared one, as
 * INSTALL.md tells («Путь назначения подставьте свой»). The folder comes from tools/install-paths.tsv. */
export const copyTo = (folder: string): string[] => COMMANDS.copy.map((line) => line.replaceAll(SHARED, folder));
/** The same folder as Windows writes it; the guide of the plugin has it so in its commands for PowerShell. */
export const onWindows = (folder: string): string => folder.replace(/^~\//, '%USERPROFILE%/').replaceAll('/', '\\');

/** Ways of the page that ran and that INSTALL.md does not name yet; the lookup skips them. Empty since 25.12.2026: the guide has them all.
 * Put a key here only with a run of its own (tests/install-checks.test.mjs), and take it out once the guide has the command. */
export const AHEAD_OF_GUIDE = [] as const satisfies readonly (keyof typeof COMMANDS)[];

/** GitHub serves this feed for every repository; no plugin file names it (curl answered 200, application/atom+xml, 10.12.2026). */
export const RELEASE_FEED = 'https://github.com/talkstream/ru-text/releases.atom';

export const ADDRESSES = {
  releaseLatest: 'https://github.com/talkstream/ru-text/releases/latest',
  notionTemplate: 'https://github.com/talkstream/ru-text/blob/main/notion/ru-text-notion-skill.md',
  clawhub: 'https://clawhub.ai/talkstream/ru-text',
} as const;

/** The platform name in tools/install-paths.tsv for each anchor of /install/; claude.ai has no row there. */
export const TSV_PLATFORM: Record<string, string | undefined> = {
  'claude-code': 'Claude Code',
  'claude-ai': undefined,
  chatgpt: 'Codex CLI',
  cursor: 'Cursor',
  copilot: 'GitHub Copilot',
  gemini: 'Gemini CLI',
  antigravity: 'Google Antigravity',
  windsurf: 'Windsurf',
  continue: 'Continue.dev',
  cline: 'Cline',
  junie: 'JetBrains Junie',
  openclaw: 'OpenClaw',
  notion: 'Notion',
};

/** The columns of tools/install-paths.tsv that the pages read. */
export interface PathRow { platform: string; scope: string; path: string; source: string; 'read-on': string }

/** The folders of one platform in one scope, in the order of the table, without repeats. */
export function pathsFor(rows: readonly PathRow[], platform: string, scope: 'user' | 'project'): string[] {
  return [...new Set(rows.filter((r) => r.platform === platform && r.scope === scope).map((r) => r.path))];
}

/** The newest `read-on` date among the rows of a platform, or undefined when the platform has no row. */
export function readOnFor(rows: readonly PathRow[], platform: string): string | undefined {
  return rows.filter((r) => r.platform === platform).map((r) => r['read-on']).sort().at(-1);
}

/** The distinct source addresses of a platform's rows. */
export function sourcesFor(rows: readonly PathRow[], platform: string): string[] {
  return [...new Set(rows.filter((r) => r.platform === platform).map((r) => r.source))];
}
