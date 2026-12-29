// A paragraph checked on the page (/check/): the one place of the site that sends a text of the reader anywhere. The server is ru-text's own; what it does
// with the text stands on the page beside the button and in the policy of the service. scripts/check-tally.mjs lets this address out on this page alone.
export const CHECK_ADDRESS = 'https://mcp.ru-text.org/page/check';
export const CHECK_PAGE = 'check';
/** The server takes no more. */
export const MOST = 1_500;
export const CHECKS_A_DAY = 100;
/** Made up for the page: wrong on purpose. */
export const SAMPLE =
  'Данный отчет был подготовлен в целях информирования сотрудников - он содержит 5 разделов. Необходимо отметить, что в январе месяце "Ромашка" выполнила план на 104 %.';

export interface Remark { readonly category: string; readonly message: string; readonly count: number }
export interface Answer { readonly corrected: string; readonly findings: readonly Remark[]; readonly findingsTotal: number; readonly left?: number }

/** An answer that is not what was agreed is no answer: a page must not show pieces of it. */
export function answerOf(body: unknown): Answer | undefined {
  const a = body as Partial<Answer> | null;
  const good = typeof a === 'object' && a !== null && typeof a.corrected === 'string' && typeof a.findingsTotal === 'number' && Array.isArray(a.findings)
    && a.findings.every((f: Partial<Remark> | null) => typeof f?.message === 'string' && typeof f.count === 'number' && typeof f.category === 'string');
  return good ? (a as Answer) : undefined;
}

/** The reasons the page has words for; all but the last two are the server's own. */
export type Trouble = 'empty' | 'long' | 'pass' | 'often' | 'limit' | 'crowd' | 'full' | 'paused' | 'later' | 'offline';
export const wordsFor = (body: unknown, troubles: Readonly<Record<Trouble, string>>): string =>
  troubles[(body as { error?: Trouble } | null | undefined)?.error ?? 'later'] ?? troubles.later;

/** How long the page waits: on some lines in Russia a connection does not break, it stands still. */
export const WAIT_MS = 20_000;

/** A ticket for one check: the server signs it for this address, it lives five minutes and is good once. */
export interface Ticket { readonly ticket: string; readonly bits: number }
/** The page asks for a new one before the old one dies on the way. */
export const TICKET_MS = 4 * 60_000;
const RIPE_MS = 1_100;
export const ticketOf = (body: unknown): Ticket | undefined => {
  const t = body as Partial<Ticket> | null | undefined;
  return typeof t?.ticket === 'string' && typeof t.bits === 'number' && t.bits <= 24 ? (t as Ticket) : undefined;
};

/** The work a ticket asks for: a number that gives the hash of the pass so many zero bits in front. A person does not see it, a program pays for every check. */
export async function passFor({ ticket, bits }: Ticket): Promise<string> {
  const code = new TextEncoder();
  // The server does not take a ticket younger than a second: nobody reads, puts a text in and presses sooner. The example is one press, so the page waits.
  const ripe = new Promise((done) => setTimeout(done, RIPE_MS));
  for (let n = 0; ; n += 1) {
    const pass = `${ticket}.${n}`;
    const hash = await crypto.subtle.digest('SHA-256', code.encode(pass));
    if (Math.clz32(new DataView(hash).getUint32(0)) >= bits) { await ripe; return pass; }
  }
}
