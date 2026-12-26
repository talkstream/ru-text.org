// The pairs of /rules/ (src/data/rule-pairs.ts) for an English reader: what the Russian of each line means and the rule in English.
import type { RULE_PAIRS } from '../rule-pairs.ts';

export interface PairEn { before: string; /** None: the words mean the same as before. */ after?: string; rule: string }

export const RULE_PAIRS_EN: Record<keyof typeof RULE_PAIRS, PairEn> = {
  'info-style': {
    before: '“Monitoring of the proper execution of instructions is carried out by the responsible persons.”',
    after: '“The responsible persons monitor the execution of instructions.”',
    rule: '“To carry out monitoring” means “to monitor”. The people are named, so let them act: “the persons monitor”. “Proper” adds nothing.',
  },
  machine: {
    before: '“It is important to understand that it is not about speed, it is about predictability.”',
    after: '“It is about predictability.”',
    rule: 'The opening tells the reader nothing, so the point goes first. Nobody had mentioned speed, so there is no need to reject it.',
  },
  grammar: {
    before: '“Under the order of 12\u00A0March, work has been suspended.”',
    rule: '«Согласно», “under” or “according to”, takes the dative case: «приказу», not «приказа».',
  },
  ux: {
    before: '“Wrong password”',
    after: '“Wrong password. Reset it with the link”',
    rule: 'An error message says what happened and what to do next. Here the second half was missing.',
  },
  business: {
    before: '“For our part, we are ready to fit in with Your schedule.”',
    after: '“We are ready to fit in with your schedule.”',
    rule: '“For our part” adds nothing here: “ready” is enough. «Вы», the polite “you”, takes a capital letter in official correspondence and a small one in an ordinary business letter.',
  },
  punctuation: {
    before: '“He said that he would come tomorrow and bring the documents that we had discussed.”',
    rule: 'Russian sets a subordinate clause off with a comma, here before «что» and «которые», the two words for “that”.',
  },
};
