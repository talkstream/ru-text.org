// Every command and address that /install/ prints is looked up in INSTALL.md of the plugin repository: a command that
// the guide no longer carries fails here, before it is published.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { COMMANDS, ADDRESSES, AHEAD_OF_GUIDE, SHARED, TSV_PLATFORM, copyTo, onWindows, pathsFor, readOnFor, sourcesFor } from '../src/lib/install-facts.ts';
import { CHATGPT_CARD } from '../src/lib/site.ts';
import { INSTALL_ANCHORS } from '../src/lib/anchors.ts';
import { parseInstallPaths } from '../src/lib/install-paths.ts';
import { ruDate, hostOf } from '../src/lib/format.ts';

const dir = new URL('../plugin-src/', import.meta.url);
const present = existsSync(new URL('INSTALL.md', dir));
const guide = present ? readFileSync(new URL('INSTALL.md', dir), 'utf8').replace(/\r/g, '') : '';

test('every command of /install/ is a line (or a line of a block) of INSTALL.md', { skip: !present }, () => {
  const lines = new Set(guide.split('\n').map((l) => l.replace(/\s+#\s.*$/, '').trim()));
  for (const [name, cmds] of Object.entries(COMMANDS)) {
    if (AHEAD_OF_GUIDE.includes(name)) continue; // each of these has a run of its own: tests/install-checks.test.mjs
    for (const c of cmds) {
      const inLine = lines.has(c) || guide.includes('`' + c + '`') || guide.includes(c);
      assert.ok(inLine, `${name}: «${c}» is not in INSTALL.md`);
    }
  }
});

// Run in empty home folders on 25.12.2026, macOS: `~/.agents/skills`, `~/.cline/skills` and, inside a project, `.continue/skills`; each run ended with 0.
test('the commands of copying are the ones of INSTALL.md; a program with a folder of its own gets the same three lines with that folder', { skip: !present }, () => {
  assert.deepEqual(copyTo(SHARED), [...COMMANDS.copy]);
  const rows = parseInstallPaths(readFileSync(new URL('tools/install-paths.tsv', dir), 'utf8'));
  for (const [platform, scope, folder] of [['Cline', 'user', '~/.cline/skills'], ['Continue.dev', 'project', '.continue/skills']]) {
    assert.ok(!pathsFor(rows, platform, 'user').includes(SHARED), `${platform} reads the shared folder now: the plain commands do`);
    assert.equal(pathsFor(rows, platform, scope)[0], folder);
    assert.ok(guide.includes(`| ${platform} | \`${folder}/\``), `${folder} is not in the table of INSTALL.md`);
    assert.deepEqual(copyTo(folder), ['git clone https://github.com/talkstream/ru-text.git', `mkdir -p ${folder}`, `cp -r ru-text/skills/ru-text ${folder}/ru-text`]);
  }
});

test('a folder as Windows writes it: the home of the user by its variable, the slashes turned; the guide has the same folder', { skip: !present }, () => {
  assert.equal(onWindows(SHARED), '%USERPROFILE%\\.agents\\skills');
  assert.equal(onWindows('.continue/skills'), '.continue\\skills');
  assert.ok(guide.includes('$env:USERPROFILE\\.agents\\skills'));
});

test('every address of /install/ is in INSTALL.md', { skip: !present }, () => {
  // The guide links its own files relatively; the page links the same file on GitHub, so the relative path is looked up.
  const blob = 'https://github.com/talkstream/ru-text/blob/main/';
  for (const [name, url] of Object.entries({ ...ADDRESSES, chatgptCard: CHATGPT_CARD })) {
    const needle = url.startsWith(blob) ? `](${url.slice(blob.length)})` : url;
    assert.ok(guide.includes(needle), `${name}: ${needle}`);
    if (url.startsWith(blob)) assert.ok(existsSync(new URL(url.slice(blob.length), dir)), `${name}: the file is not in the plugin`);
  }
});

test('a command that INSTALL.md does not carry would fail: the lookup is not vacuous', { skip: !present }, () => {
  assert.equal(guide.includes('claude plugin install ru-text@elsewhere'), false);
});

test('the anchors of the home page and the platforms of the table agree', () => {
  assert.deepEqual(Object.keys(TSV_PLATFORM).sort(), [...INSTALL_ANCHORS].sort());
});

const tsv = 'platform\tscope\tpath\tsource\tread-on\nA\tuser\t~/x\thttps://a.example/1\t2026-12-01\nA\tproject\t.x\thttps://a.example/1\t2026-12-08\nA\tuser\t~/y\thttps://a.example/2\t2026-11-30\nB\tplugin\t-\thttps://b.example\t2026-12-02\n';
test('pathsFor, readOnFor, sourcesFor: by scope, newest date, distinct sources', () => {
  const rows = parseInstallPaths(tsv);
  assert.deepEqual(pathsFor(rows, 'A', 'user'), ['~/x', '~/y']);
  assert.deepEqual(pathsFor(rows, 'A', 'project'), ['.x']);
  assert.deepEqual(pathsFor(rows, 'B', 'user'), []);
  assert.equal(readOnFor(rows, 'A'), '2026-12-08');
  assert.equal(readOnFor(rows, 'Z'), undefined);
  assert.deepEqual(sourcesFor(rows, 'A'), ['https://a.example/1', 'https://a.example/2']);
});

test('ruDate writes a date with no-break spaces; a malformed one throws; hostOf reads the host', () => {
  assert.equal(ruDate('2026-12-08'), '8 декабря 2026');
  assert.equal(ruDate('2027-01-31'), '31 января 2027');
  assert.throws(() => ruDate('8 декабря'), /not a date/);
  assert.throws(() => ruDate('2026-13-01'), /not a date/);
  assert.equal(hostOf('https://docs.github.com/en/copilot'), 'docs.github.com');
});
