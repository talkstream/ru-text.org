// The night of the site (28.12.2026): it was hard to read while every pair of its colours passed WCAG. So a pair has a floor and, where a reader looks
// long or at a large thing, a ceiling: what shines tires as much as what is dim. The measure is APCA (Lc, W3C's draft for WCAG 3, version 0.1.9), which knows that
// light words on dark are not dark words on light; the ratio of WCAG 2 is asked too, for it is the law of today.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const tokens = Object.fromEntries([...readFileSync('src/styles/tokens.css', 'utf8').matchAll(/--color-([a-z0-9-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
const css = readFileSync('src/styles/global.css', 'utf8');
/** The roles of the night, read from the block of the chosen theme. */
const block = (from) => css.slice(css.indexOf(from), css.indexOf('}', css.indexOf(from)));
const rolesOf = (text) => Object.fromEntries([...text.matchAll(/--([a-z0-9-]+): var\(--color-([a-z0-9-]+)\)/g)].map((m) => [m[1], m[2]]));
const chosen = rolesOf(block(":root[data-theme='dark'] {"));
const system = rolesOf(block(":root:not([data-theme='light']) {"));

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
export const wcag = (a, b) => {
  const y = (hex) => channels(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const [hi, lo] = [y(a), y(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
};
/** APCA 0.1.9, the absolute value: what it says of light words is negative. */
export const apca = (words, ground) => {
  const y = (hex) => {
    const v = channels(hex).reduce((s, c, i) => s + c ** 2.4 * [0.2126729, 0.7151522, 0.072175][i], 0);
    return v < 0.022 ? v + (0.022 - v) ** 1.414 : v;
  };
  const [t, g] = [y(words), y(ground)];
  if (Math.abs(g - t) < 0.0005) return 0;
  const c = g > t ? (g ** 0.56 - t ** 0.57) * 1.14 : (g ** 0.65 - t ** 0.62) * 1.14;
  return Math.abs(c) < 0.1 ? 0 : (Math.abs(c) - 0.027) * 100;
};

/** What stands on what: the least and the most of Lc, the least of WCAG. */
const PAIRS = [
  ['fg', 'bg', 75, 90, 7, 'the running text'],
  ['fg', 'bg-2', 75, 90, 7, 'the text of a panel'],
  ['head', 'bg', 80, 92, 7, 'a heading, up to 56 px and bold'],
  ['fg-soft', 'bg', 55, 75, 4.5, 'a caption'],
  ['fg-soft', 'foot', 55, 75, 4.5, 'a caption of the footer'],
  ['fg', 'over', 70, 90, 4.5, 'a line of the open menu'],
  ['fg', 'lift', 70, 90, 4.5, 'a line of the menu under the pointer'],
  ['fg', 'press', 70, 92, 4.5, 'a pressed line'],
  ['fg', 'spot', 70, 90, 4.5, 'the chosen place of the example'],
  ['accent-word', 'foot', 40, 75, 4.5, 'red words of the footer'],
  ['on-action', 'action', 65, 90, 4.5, 'the words of the red button'],
  ['action', 'bg', 0, 40, 3, 'the red button on the page'],
  ['edge', 'bg', 25, 60, 3, 'the frame of a second button'],
  ['edge', 'bg-2', 25, 60, 3, 'the frame of a button of a panel'],
  ['fg-faint', 'bg', 25, 60, 3, 'the ring of a choice, the line under a link'],
  ['ok', 'bg', 40, 75, 4.5, 'a green mark'],
  ['on-mass', 'mass', 60, 92, 4.5, 'the letters of a lit sign'],
  ['on-plate', 'plate', 30, 60, 4.5, 'the letters of a sign that must not hang'],
  ['figure', 'bg', 60, 85, 4.5, 'a small shape'],
  ['accent', 'bg', 30, 60, 3, 'the red of a drawing and of a wave'],
  ['accent', 'mass', 30, 60, 3, 'the red mark of a lit sign'],
  ['accent', 'spot', 20, 60, 3, 'the wave under the chosen place'],
];
/** Neighbours in a drawing whose difference has a meaning: old and new, was and is, a working day and a day of answers, a sign that may hang and one that must not. */
const APART = [['figure', 'dash', 2.4], ['dash', 'pale', 2.1], ['dash', 'bg', 3], ['pale', 'bg', 1.5], ['mass', 'plate', 1.35], ['plate', 'bg', 1.05], ['bg', 'bg-2', 1.15], ['bg', 'mass', 1.25], ['pale', 'leaf', 1.3], ['leaf', 'bg', 1.1],
  ['spot', 'bg', 1.3], ['hover', 'bg', 1.05], ['lift', 'over', 1.2], ['on-panel', 'bg-2', 1.2]];
/** Ink is ink by night too: what is large and black by day, a panel and the menu are darker than the page. A lamp among the drawings is what tired the eye most. */
const DARKER = ['mass', 'bg-2', 'over', 'foot', 'press'];

const problemsOf = (roles, colours) => {
  const at = (role) => {
    const hex = colours[roles[role]];
    assert.ok(hex, `the night has no colour for --${role}`);
    return hex;
  };
  const out = [];
  for (const [words, ground, least, most, ratio, what] of PAIRS) {
    const [lc, r] = [apca(at(words), at(ground)), wcag(at(words), at(ground))];
    if (lc < least || lc > most) out.push(`${what}: Lc ${lc.toFixed(1)}, ${least} to ${most}`);
    if (r < ratio) out.push(`${what}: ${r.toFixed(2)}:1, at least ${ratio}`);
  }
  for (const [a, b, least] of APART) if (wcag(at(a), at(b)) < least) out.push(`${a} and ${b} run together: ${wcag(at(a), at(b)).toFixed(2)}, at least ${least}`);
  // A sign that may hang is seen before the one that must not: by day the first is black, so by night the second stands out less than half as much.
  if (2 * (wcag(at('plate'), at('bg')) - 1) > wcag(at('mass'), at('bg')) - 1) out.push('a sign that must not hang is seen better than the one that may');
  const lum = (hex) => channels(hex).reduce((s, c) => s + c, 0);
  for (const role of DARKER) if (lum(at(role)) >= lum(at('bg'))) out.push(`--${role} is not darker than the page`);
  return out;
};

test('the measures agree with their published values', () => {
  assert.equal(wcag('#000000', '#ffffff').toFixed(2), '21.00');
  // github.com/Myndex/apca-w3: the pairs its readme gives for a check.
  for (const [t, b, lc] of [['#888888', '#ffffff', 63.1], ['#ffffff', '#888888', 68.5], ['#000000', '#aaaaaa', 58.1], ['#aaaaaa', '#000000', 56.2]])
    assert.ok(Math.abs(apca(t, b) - lc) < 0.1, `${t} on ${b}: ${apca(t, b)}`);
});

test('the night is written twice, and both times the same: the colours, the weights and all', () => {
  const all = (text) => Object.fromEntries([...text.matchAll(/(--[a-z0-9-]+|color-scheme): ([^;]+);/g)].map((m) => [m[1], m[2]]));
  const [a, b] = [all(block(":root[data-theme='dark'] {")), all(block(":root:not([data-theme='light']) {"))];
  assert.ok(Object.keys(a).length > 25);
  assert.deepEqual(a, b);
  assert.deepEqual(chosen, system);
});

test('the day is ink on paper: the tests of a browser read their colours from the styles, so here the styles are held to the tokens', () => {
  const day = rolesOf(block(':root {'));
  const want = { bg: 'paper', 'bg-2': 'paper-2', fg: 'ink', head: 'ink', edge: 'ink', 'fg-soft': 'ink-soft', 'fg-faint': 'ink-faint', rule: 'line', accent: 'accent', ok: 'ok' };
  assert.deepEqual(Object.fromEntries(Object.keys(want).map((k) => [k, day[k]])), want);
});

test('no pair of the night is too dim for its size or shines more than its size bears; greys that mean something stay apart', () => {
  assert.deepEqual(problemsOf(chosen, tokens), []);
});

test('the night before 28.12.2026 is red here: all that is light was one white, two greys were one, a sign was a lamp', () => {
  const was = { ...tokens, night: '#18181b', 'night-2': '#232326', 'line-night': '#38383d', 'pale-night': '#38383d', 'night-deep': '#f4f3ee', 'on-deep-night': '#18181b', 'on-night': '#f4f3ee', 'on-night-head': '#f4f3ee', 'on-night-soft': '#b9b5ad', 'dash-night': '#b9b5ad', 'figure-night': '#f4f3ee', 'action-night': '#f0564a', 'on-action-night': '#18181b' };
  const found = problemsOf(chosen, was);
  for (const what of ['the running text: Lc 98.8, 75 to 90', 'a heading, up to 56 px and bold: Lc 98.8, 80 to 92', 'the words of the red button: Lc 41.8, 65 to 90', 'figure and dash run together: 1.84, at least 2.4', '--mass is not darker than the page']) assert.ok(found.includes(what), `${what}\n${found.join('\n')}`);
});

test('a sign that must not hang, as bright as it was refused, is red', () => {
  const found = problemsOf(chosen, { ...tokens, 'plate-night': '#383633', 'on-plate-night': '#a8a29a' });
  assert.ok(found.includes('a sign that must not hang is seen better than the one that may'), found.join('\n'));
});

/** What a finger leaves: the ink of a touch over the ground of a press. By night they go opposite ways, and a thin touch put the press out: 1.01 to 1. */
const touch = (tap) => {
  const mix = (a, b) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * tap + parseInt(b.slice(i, i + 2), 16) * (1 - tap)).toString(16).padStart(2, '0')).join('')}`;
  const at = (role) => tokens[chosen[role]];
  return Math.min(...['bg', 'over'].map((ground) => wcag(mix(at('fg'), at('press')), at(ground))));
};
test('a touch is seen by night on the page and in the menu', () => {
  const tap = Number(/--tap: (\d+)%/.exec(block(":root[data-theme='dark'] {"))[1]) / 100;
  assert.ok(touch(tap) >= 1.4, `${touch(tap).toFixed(2)}`);
  assert.ok(touch(0.12) < 1.1, 'the touch of the day would be seen by night too, so this test holds nothing');
});

test('no two greys of the page are of a cold and of a warm light: the night is of one hue', () => {
  for (const name of Object.keys(tokens).filter((n) => /night/.test(n) && !/^(accent|action|on-action|ok)/.test(n))) {
    const [r, g, b] = channels(tokens[name]);
    assert.ok(r >= g && g >= b && r > b, `--color-${name} ${tokens[name]} is not warm`);
  }
});
