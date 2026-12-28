// Theme choice: the system setting by default, a button in the header overrides it and the choice is
// kept in localStorage. The boot script runs in <head>, before the first paint, so a stored choice
// never flashes the other theme. It is inline, and its SHA-256 goes into the page's CSP through
// Astro.csp.insertScriptHash. Measured 09.12.2026 on Astro 7.4.14: Astro writes the CSP <meta> AFTER
// the head elements of the layout, and a <meta> policy governs only what follows it, so today the
// browser runs this script whatever the hash. The hash is inserted anyway: check-html requires one
// for every inline script (and goes red without it), and the script stays allowed if the <meta>
// ever moves above it.
// It also marks <html> with the class «js»: the theme button is shown only then — without
// JavaScript the page follows the system setting and offers no button that cannot work.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { THEME_KEY } from './theme-key';

export { THEME_KEY };

/** The grounds of the two themes, read from the tokens: a colour written here by hand would stay behind when they change. */
const tokens = readFileSync('src/styles/tokens.css', 'utf8');
const ground = (name: string): string => {
  const hex = new RegExp(`--color-${name}: (#[0-9a-f]{6});`).exec(tokens)?.[1];
  if (!hex) throw new Error(`tokens.css has no --color-${name}`);
  return hex;
};
export const GROUND = { light: ground('paper'), dark: ground('night') } as const;

/**
 * Puts a choice on the page: the mark the styles go by, the colour of the bar of the browser, and the scheme of what the browser draws by itself, which it does before the
 * style sheet has come. No choice: the system decides. It runs at the start, when a page kept for «back» is
 * shown again, when a tab beside has stored a choice, and at a press: the button sends the event of the storage itself, with the theme in `detail`, for storage may be closed.
 */
export const THEME_BOOT =
  `{let d=document,r=d.documentElement,g=e=>{try{var t=e?.detail||localStorage.getItem('${THEME_KEY}')}catch{return}` +
  `if(t!='light'&&t!='dark')t='';t?r.dataset.theme=t:delete r.dataset.theme;` +
  `for(let m of d.querySelectorAll('[data-of]'))m.media=t?t==m.dataset.of?'':'not all':'(prefers-color-scheme:'+m.dataset.of+')';` +
  `d.querySelector('[name=color-scheme]').content=t||'light dark'};` +
  `r.classList.add('js');g();onpageshow=onstorage=g}`;

/**
 * The first thing of <body>. A script waits for the style sheet and the parser waits for the script, so no part of the page exists before its
 * styles do. Without it a sheet that comes late finds the buttons in the look of the browser, and they fade out of it while the page loads:
 * Chromium at times, WebKit at every address that opens a line (measured 26.12.2026; e2e/motion.spec.ts holds it).
 */
export const HOLD = '0';

export const cspHash = (body: string): `sha256-${string}` => `sha256-${createHash('sha256').update(body).digest('base64')}`;
