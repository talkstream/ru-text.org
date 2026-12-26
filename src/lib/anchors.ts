// Anchors of /install/ and /rules/ that other pages, old links and the catalogues lead to. Each id sits on a real
// heading (a platform on /install/, an area of the corpus or the sources on /rules/), in English words, the
// same for the Russian and the English page.
export const INSTALL_ANCHORS = [
  'claude-code', 'claude-ai', 'chatgpt', 'cursor', 'copilot', 'gemini', 'antigravity',
  'windsurf', 'continue', 'cline', 'junie', 'openclaw', 'notion',
] as const;
export const RULES_ANCHORS = [
  'typography', 'info-style', 'punctuation', 'grammar', 'ux', 'business', 'machine', 'sources',
] as const;
