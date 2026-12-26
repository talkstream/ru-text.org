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
import { THEME_KEY } from './theme-key';

export { THEME_KEY };

export const THEME_BOOT =
  `(function(){var d=document.documentElement;d.classList.add('js');` +
  `try{var t=localStorage.getItem('${THEME_KEY}');if(t==='light'||t==='dark')d.dataset.theme=t}catch(e){}})()`;

/**
 * The first thing of <body>. A script waits for the style sheet and the parser waits for the script, so no part of the page exists before its
 * styles do. Without it a sheet that comes late finds the buttons in the look of the browser, and they fade out of it while the page loads:
 * Chromium at times, WebKit at every address that opens a line (measured 26.12.2026; e2e/motion.spec.ts holds it).
 */
export const HOLD = '0';

export const cspHash = (body: string): `sha256-${string}` => `sha256-${createHash('sha256').update(body).digest('base64')}`;
