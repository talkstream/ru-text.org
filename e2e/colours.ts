// The colours of the two themes as the styles say them: a role of global.css, followed to its token. A test that wrote a colour by hand was red at every change of the
// palette, and said nothing of the site.
import { readFileSync } from 'node:fs';

type Scheme = 'light' | 'dark';
const tokens = readFileSync('src/styles/tokens.css', 'utf8');
const css = readFileSync('src/styles/global.css', 'utf8');
const inBlock = (from: string): Map<string, string> => {
  const start = css.indexOf(from);
  if (start < 0) throw new Error(`global.css has no «${from}»`);
  return new Map([...css.slice(start, css.indexOf('\n}', start)).matchAll(/--([a-z0-9-]+): ([^;]+);/g)].map((m) => [m[1], m[2]]));
};
const day = inBlock(':root {');
const night = inBlock(":root[data-theme='dark'] {");

/** «rgb(24, 24, 27)», the way a browser says a colour. */
export function colour(scheme: Scheme, role: string): string {
  let value = (scheme === 'dark' ? night.get(role) : undefined) ?? day.get(role);
  for (let i = 0; value && i < 5; i++) {
    const name = /^var\(--([a-z0-9-]+)\)$/.exec(value)?.[1];
    if (!name) break;
    value = name.startsWith('color-') ? new RegExp(`--${name}: ([^;]+);`).exec(tokens)?.[1] : ((scheme === 'dark' ? night.get(name) : undefined) ?? day.get(name));
  }
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(value ?? '');
  if (!hex) throw new Error(`--${role} of the ${scheme} theme is no colour: ${value}`);
  return `rgb(${hex.slice(1).map((h) => parseInt(h, 16)).join(', ')})`;
}
