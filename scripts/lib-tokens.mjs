// Shared parser for the front matter of the site's design file (a small YAML subset:
// nested maps, scalar values, optional quotes). No dependency: the site keeps its dependency count low.
// Duplicate keys: the last one wins, and a duplicate with a DIFFERENT value is an error.

export function parseFrontMatter(text) {
  const lines = text.split('\n');
  if (lines[0] !== '---') throw new Error('front matter must start with ---');
  const end = lines.indexOf('---', 1);
  if (end < 0) throw new Error('front matter is not closed');
  const flat = new Map();
  const stack = []; // [{indent, key}]
  for (const [i, raw] of lines.slice(1, end).entries()) {
    if (!raw.trim() || raw.trimStart().startsWith('#')) continue;
    const m = /^( *)([A-Za-z0-9_-]+):(?: +(.*))?$/.exec(raw);
    if (!m) throw new Error(`line ${i + 2}: cannot parse «${raw}»`);
    const indent = m[1].length;
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    const path = [...stack.map((s) => s.key), m[2]].join('.');
    if (m[3] === undefined || m[3] === '') {
      stack.push({ indent, key: m[2] });
      continue;
    }
    const value = m[3].replace(/^"(.*)"$/, '$1');
    if (flat.has(path) && flat.get(path) !== value) {
      throw new Error(`duplicate key ${path} with different values`);
    }
    flat.set(path, value);
  }
  return flat;
}

// Tokens that become CSS custom properties. Components reference tokens and are not
// custom properties; font families come from the Astro fonts API (--font-golos) and
// the system monospace stack, so they are not tokens either.
export function expectedProperties(flat) {
  const out = new Map();
  for (const [path, value] of flat) {
    const [group, name, prop] = path.split('.');
    if (group === 'colors') out.set(`--color-${name}`, value);
    else if (group === 'spacing') out.set(`--space-${name}`, value);
    else if (group === 'rounded') out.set(`--radius-${name}`, value);
    else if (group === 'motion') out.set(`--motion-${name}`, value);
    else if (group === 'typography' && prop !== 'fontFamily') {
      const suffix = { fontSize: 'size', fontWeight: 'weight', lineHeight: 'line', letterSpacing: 'tracking' }[prop];
      if (!suffix) throw new Error(`unknown typography property ${path}`);
      out.set(`--type-${name}-${suffix}`, value);
    }
  }
  return out;
}

export function fontFamilies(flat) {
  return new Set([...flat].filter(([p]) => p.endsWith('.fontFamily')).map(([, v]) => v));
}

export function parseCustomProperties(css) {
  const out = new Map();
  for (const m of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) out.set(m[1], m[2].trim());
  return out;
}

export function toCss(props) {
  const body = [...props].map(([k, v]) => `  ${k}: ${v};`).join('\n');
  return `/* Generated from design/tokens-source.yml by \`node scripts/check-tokens.mjs --print\`; checked by \`npm run check:tokens\`. */\n:root {\n${body}\n}\n`;
}
