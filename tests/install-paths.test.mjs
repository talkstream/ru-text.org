// Golden test of the install-paths reader: the parsed rows of a real copy of
// the plugin's tools/install-paths.tsv are committed as a fixture; any change of the parser that
// changes the rows fails here. The reader works by column NAME, so reordering the columns and
// appending new ones must not change the rows it reports for the columns the site uses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseInstallPaths, loadInstallPaths, REQUIRED_COLUMNS } from '../src/lib/install-paths.ts';

const fx = (name) => new URL(`./fixtures/${name}`, import.meta.url);
const tsv = readFileSync(fx('install-paths.2026-12-08.tsv'), 'utf8');
const expected = JSON.parse(readFileSync(fx('install-paths.2026-12-08.expected.json'), 'utf8'));

test('golden: the committed copy parses to the committed rows', () => {
  assert.deepEqual(parseInstallPaths(tsv), expected);
});

test('golden: row count and platform set', () => {
  assert.equal(expected.length, 36);
  assert.equal(new Set(expected.map((r) => r.platform)).size, 12);
});

test('by name: columns reordered in the header give the same rows', () => {
  const lines = tsv.split('\n').filter((l) => l && !l.startsWith('#'));
  const reorder = (line) => { const c = line.split('\t'); return [c[4], c[3], c[2], c[1], c[0]].join('\t'); };
  const flipped = lines.map(reorder).join('\n');
  const rows = parseInstallPaths(flipped);
  assert.deepEqual(rows.map((r) => ({ ...r })), expected.map((r) => ({ ...r })));
});

test('by name: a column appended at the end is kept and does not move the others', () => {
  const lines = tsv.split('\n').filter((l) => l && !l.startsWith('#'));
  const withExtra = lines.map((l, i) => `${l}\t${i === 0 ? 'command' : `cmd-${i}`}`).join('\n');
  const rows = parseInstallPaths(withExtra);
  assert.equal(rows.length, expected.length);
  for (const [i, r] of rows.entries()) {
    for (const name of REQUIRED_COLUMNS) assert.equal(r[name], expected[i][name]);
    assert.equal(r.command, `cmd-${i + 1}`);
  }
});

test('a missing required column is an error that names the column', () => {
  assert.throws(() => parseInstallPaths('platform\tscope\tpath\tsource\nCodex\tuser\t~/x\thttps://a'), /read-on/);
});

test('a row with the wrong number of cells is an error', () => {
  assert.throws(() => parseInstallPaths('platform\tscope\tpath\tsource\tread-on\nCodex\tuser'), /line 2 has 2 cells/);
});

test('an empty file and a header without rows are errors', () => {
  assert.throws(() => parseInstallPaths('# only a comment\n'), /no header/);
  assert.throws(() => loadInstallPaths(new URL('./fixtures/empty-plugin/', import.meta.url).pathname), /ENOENT|no rows/);
});

test('live file: when the plugin checkout is present its header still carries the names we read', { skip: !existsSync(`${process.env.PLUGIN_DIR ?? './plugin-src'}/tools/install-paths.tsv`) && 'no plugin checkout' }, () => {
  const rows = loadInstallPaths();
  assert.ok(rows.length > 0);
  for (const name of REQUIRED_COLUMNS) assert.ok(name in rows[0]);
  assert.ok(rows.every((r) => r.platform && r.path));
});

test('duplicate header names are an error', () => {
  assert.throws(() => parseInstallPaths('platform\tscope\tpath\tsource\tread-on\tpath\nA\tu\tp\ts\tr\tq'), /duplicate column/);
});

test('# lines are comments only before the header; after it a # line is a row and fails the cell count', () => {
  assert.throws(() => parseInstallPaths('platform\tscope\tpath\tsource\tread-on\n# not a comment\nA\tu\tp\ts\tr'), /line 2 starts with # after the header/);
});

test('error line numbers are file lines, comments and blank lines included', () => {
  const text = '# c1\n\n# c2\nplatform\tscope\tpath\tsource\tread-on\nA\tu\tp\ts\tr\nB\tonly';
  assert.throws(() => parseInstallPaths(text), /line 6 has 2 cells/);
});

test('the loader rejects an empty required cell', () => {
  const dir = mkdtempSync(join(tmpdir(), 'gate-ip-'));
  try {
    mkdirSync(join(dir, 'tools'));
    writeFileSync(join(dir, 'tools/install-paths.tsv'), 'platform\tscope\tpath\tsource\tread-on\nA\tuser\t\ts\tr\n');
    assert.throws(() => loadInstallPaths(dir), /empty «path»/);
    writeFileSync(join(dir, 'tools/install-paths.tsv'), 'platform\tscope\tpath\tsource\tread-on\nA\tuser\tp\ts\tr\n');
    assert.equal(loadInstallPaths(dir).length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
