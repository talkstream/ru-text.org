// Facts that pages read from the plugin's files: the tells, the versions, the skill size, the manifest version.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readdirSync, readFileSync } from 'node:fs';
import { TELLS, addendaFiles, tellsOf, versionsOf, manifestVersion, contextKb, ALWAYS_READ, READ_ON_DEMAND } from '../src/lib/plugin-facts.ts';

const ad = (n) => `## AD-${n}. English title ${n} (русское название ${n})\n\ntext\n`;
const addenda = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => ad(from + i)).join('\n');

test('tellsOf: the seventeen tells in order; AD-18 is not one of them', () => {
  const t = tellsOf(addenda(1, 18));
  assert.equal(t.length, TELLS);
  assert.deepEqual(t[0], { id: 1, ru: 'русское название 1' });
});

test('addendaFiles: the index first, then the rule files; nothing else', () => {
  assert.deepEqual(addendaFiles(['ux-writing.md', 'addenda-voice.md', 'addenda.md', 'addenda-marks.md', 'addenda.txt', 'my-addenda.md']), ['addenda.md', 'addenda-marks.md', 'addenda-voice.md']);
  assert.deepEqual(addendaFiles([]), []);
});

test('tellsOf: rules spread over files come out in the order of their numbers', () => {
  assert.deepEqual(tellsOf(addenda(9, 18) + '\n' + addenda(1, 8)).map((t) => t.id), Array.from({ length: TELLS }, (_, i) => i + 1));
});

test('tellsOf: a missing tell, a gap and a tell met twice all stop the build', () => {
  assert.throws(() => tellsOf(addenda(1, 18) + '\n' + addenda(3, 3)), /AD-1…AD-17/);
  assert.throws(() => tellsOf(addenda(1, 16)), /AD-1…AD-17/);
  assert.throws(() => tellsOf(addenda(1, 5) + '\n' + addenda(7, 18)), /AD-1…AD-17/);
  assert.throws(() => tellsOf(addenda(2, 18)), /AD-1…AD-17/);
});

test('versionsOf: version, date and the words after the dash, in the file order', () => {
  const v = versionsOf('## [2.11.0] - 2026-12-06 — Claude directory build\n\ntext\n\n## [2.10.10] - 2026-10-18\n\n### Fixed\n');
  assert.deepEqual(v, [{ version: '2.11.0', date: '2026-12-06', note: 'Claude directory build' }, { version: '2.10.10', date: '2026-10-18', note: '' }]);
  assert.deepEqual(versionsOf('## Unreleased'), []);
});

function plugin(skillBytes, version) {
  const dir = mkdtempSync(join(tmpdir(), 'plugin-'));
  mkdirSync(join(dir, 'skills/ru-text'), { recursive: true });
  writeFileSync(join(dir, 'skills/ru-text/SKILL.md'), 'x'.repeat(skillBytes));
  if (version !== null) {
    mkdirSync(join(dir, '.claude-plugin'));
    writeFileSync(join(dir, '.claude-plugin/plugin.json'), JSON.stringify(version === undefined ? {} : { version }));
  }
  return dir;
}

test('manifestVersion: a semver string, or undefined when the manifest states none', () => {
  const a = plugin(10, '2.10.10');
  const b = plugin(10, undefined);
  const c = plugin(10, 'latest');
  try {
    assert.equal(manifestVersion(a), '2.10.10');
    assert.equal(manifestVersion(b), undefined);
    assert.equal(manifestVersion(c), undefined);
  } finally { for (const d of [a, b, c]) rmSync(d, { recursive: true, force: true }); }
});

test('contextKb: the descriptions, the file of a call, the least and the most of a full check; a skill without a description stops the build', () => {
  const dir = mkdtempSync(join(tmpdir(), 'plugin-'));
  try {
    const skill = (name, bytes) => {
      mkdirSync(join(dir, 'skills', name), { recursive: true });
      const head = `---\nname: ${name}\ndescription: >\n  ${'a'.repeat(511)}\n  b\n---\n`;
      writeFileSync(join(dir, 'skills', name, 'SKILL.md'), head + 'x'.repeat(bytes - head.length));
    };
    skill('ru-text', 4096); skill('ru-check', 8192); skill('ru-score', 2048);
    mkdirSync(join(dir, 'skills/ru-text/references'));
    for (const f of [...ALWAYS_READ, ...READ_ON_DEMAND]) writeFileSync(join(dir, 'skills/ru-text/references', f), 'x'.repeat(1024));
    // 3 × 513 bytes = 1.5 KB; 8 + 6 files of 1 KB; six more on demand
    assert.deepEqual(contextKb(dir), { before: '1,5', call: 4, index: 1, full: 14, fullMost: 20 });
    writeFileSync(join(dir, 'skills/ru-score/SKILL.md'), 'no description');
    assert.throws(() => contextKb(dir), /ru-score\/SKILL\.md has no folded description/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

const real = new URL('../plugin-src/', import.meta.url);
test('contextKb: every file of the real plugin is either always read, read on demand, or not a rule file', () => {
  const files = readdirSync(new URL('skills/ru-text/references/', real));
  assert.deepEqual(files.filter((f) => ![...ALWAYS_READ, ...READ_ON_DEMAND].includes(f)).sort(), ['scoring.md', 'sources.md']);
});

test('the real plugin: seventeen tells, a changelog with versions', { skip: !existsSync(new URL('README.md', real)) }, () => {
  assert.equal(tellsOf(addendaFiles(readdirSync(new URL('skills/ru-text/references/', real))).map((f) => readFileSync(new URL(`skills/ru-text/references/${f}`, real), 'utf8')).join('\n')).length, 17);
  assert.ok(versionsOf(readFileSync(new URL('CHANGELOG.md', real), 'utf8')).length > 30);
});
