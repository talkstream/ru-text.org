// The English words for src/lib/copy.ts: the meaning of the install sentence, the names of the platforms and the seven topics of the rules.
import type { INSTALL_ANCHORS, RULES_ANCHORS } from '../../lib/anchors.ts';
import { PLATFORM_LABELS } from '../../lib/copy.ts';

/** What the install sentence says, in short: it stands in brackets before the sentence itself, which is Russian. */
export const PHRASE_EN = 'Install the skill for all projects and call it for work on the quality of Russian text';

export const LABELS_EN: Record<(typeof INSTALL_ANCHORS)[number], string> = { ...PLATFORM_LABELS, 'claude-ai': 'claude.ai and the Claude app', chatgpt: 'ChatGPT and Codex' };

/** The name and the line of each topic; the order is the one of AREAS. */
export const AREAS_EN: Record<Exclude<(typeof RULES_ANCHORS)[number], 'sources'>, readonly [name: string, line: string]> = {
  typography: ['Typography', 'Quotation marks, dashes, non-breaking spaces, digit grouping, abbreviations.'],
  'info-style': ['Officialese and information style', 'Officialese (kantselyarit) is the heavy style of Russian paperwork; information style is its opposite, short and factual prose. A catalogue of 92 stop words (filler), the structure of a text, facts instead of judgements.'],
  machine: ['Tells of AI-written text', '17 tells, and for each the case where the device is legitimate.'],
  grammar: ['Grammar and style', 'Agreement, pleonasms, verb government, adverbial participles, homophones.'],
  ux: ['Interface text', 'Buttons, errors, empty states, forms, notifications, confirmation dialogs.'],
  business: ['Business correspondence', 'Letters, messaging apps, tone, meeting notes.'],
  punctuation: ['Punctuation', 'Complex sentences, comma traps, introductory words.'],
};
