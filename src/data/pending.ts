// Everything on the site that waits for a word or a check, in one list; the release build reads it (src/lib/pending.ts).
import type { Pending } from '../lib/pending.ts';
import { STUBS_EN } from '../lib/pages.ts';
import { chatRulesPending } from './chat-rules.ts';
import { companyPending } from './company.ts';
import { measurePending, runPending } from './measure.ts';
import { russiaPending } from './russia.ts';

const english: Pending[] = STUBS_EN.length ? [{ id: 'english', what: `английские страницы без перевода: ${STUBS_EN.length}`, waits: 'перевод, шаг 4.9' }] : [];

export const PENDING: readonly Pending[] = [...chatRulesPending(), ...companyPending(), ...measurePending(), ...runPending(), ...russiaPending(), ...english];
