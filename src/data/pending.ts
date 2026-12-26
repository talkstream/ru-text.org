// Everything on the site that waits for a word or a check, in one list; the release build reads it (src/lib/pending.ts).
import type { Pending } from '../lib/pending.ts';
import { chatRulesPending } from './chat-rules.ts';
import { companyPending } from './company.ts';
import { measurePending, runPending } from './measure.ts';
import { russiaPending } from './russia.ts';

export const PENDING: readonly Pending[] = [...chatRulesPending(), ...companyPending(), ...measurePending(), ...runPending(), ...russiaPending()];
