// Gate: src/styles/tokens.css must equal the tokens of design/tokens-source.yml. That check is
// mandatory and runs in CI. design/tokens-source.yml is the public source of truth.
// Local step (`npm run check:tokens:local`, flag --require-design): the copy must also equal the
// front matter of the design file that DESIGN_MD names; with DESIGN_MD unset the flag makes the
// run FAIL instead of silently skipping the comparison.
// `--if-design` runs the local comparison when DESIGN_MD is set and prints a «skipped» line otherwise.
// Usage: node scripts/check-tokens.mjs [--root DIR] [--print] [--require-design | --if-design]
import { readFileSync, existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { rootOf } from './lib-safe.mjs';
import { fontFamilies, expectedProperties, parseCustomProperties, parseFrontMatter, toCss } from './lib-tokens.mjs';

const args = process.argv.slice(2);
const root = rootOf(args);
const flat = parseFrontMatter(readFileSync(join(root, 'design/tokens-source.yml'), 'utf8'));
const expected = expectedProperties(flat);

if (args.includes('--print')) {
  process.stdout.write(toCss(expected));
  process.exit(0);
}

const problems = [];
const css = parseCustomProperties(readFileSync(join(root, 'src/styles/tokens.css'), 'utf8'));
for (const [k, v] of expected) {
  if (!css.has(k)) problems.push(`missing in tokens.css: ${k}: ${v}`);
  else if (css.get(k) !== v) problems.push(`differs: ${k} is ${css.get(k)} in tokens.css, ${v} in the source`);
}
for (const k of css.keys()) if (!expected.has(k)) problems.push(`not in the source: ${k}`);
const families = fontFamilies(flat);
for (const f of families) if (!['Golos Text', 'ui-monospace'].includes(f)) problems.push(`unknown font family ${f}`);

const requireDesign = args.includes('--require-design');
const designMd = process.env.DESIGN_MD;
if (args.includes('--if-design') && !designMd) {
  console.log('check-tokens: skipped the comparison with the design file: DESIGN_MD not set (CI runs the copy check only)');
  process.exit(0);
}
let sourceNote = 'DESIGN_MD not set: the copy was not compared with the design file';
if (requireDesign && !designMd) problems.push('--require-design needs DESIGN_MD to name the design file');
if (designMd) {
  // The design file lives outside this repository by nature; it must at least be a file called DESIGN.md.
  if (basename(designMd) !== 'DESIGN.md') problems.push(`DESIGN_MD must name a file called DESIGN.md, got ${basename(designMd)}`);
  else if (!existsSync(designMd)) problems.push(`DESIGN_MD names a missing file: ${designMd}`);
  else {
    const upstream = parseFrontMatter(readFileSync(designMd, 'utf8'));
    upstream.delete('description'); // names private paths; the copy omits it
    const a = JSON.stringify([...upstream]);
    const b = JSON.stringify([...flat]);
    if (a !== b) {
      const keys = new Set([...upstream.keys(), ...flat.keys()]);
      for (const k of keys) if (upstream.get(k) !== flat.get(k)) problems.push(`copy differs from DESIGN.md at ${k}: «${flat.get(k)}» vs «${upstream.get(k)}»`);
    }
    sourceNote = `copy compared with ${designMd}`;
  }
}

console.log(`tokens: ${expected.size} custom properties expected, ${css.size} found; ${sourceNote}`);
if (problems.length) {
  for (const p of problems) console.error(`FAIL ${p}`);
  process.exit(1);
}
console.log('check-tokens: ok');
