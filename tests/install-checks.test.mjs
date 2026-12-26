// Every platform of /install/ has its terms and a source, and only the one whose installation ran says that it works.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { CHECKS, NOT_RUN, ASKS, RELEASE, CHECKED_ON } from '../src/data/install-checks.ts';
import { COMMANDS, AHEAD_OF_GUIDE } from '../src/lib/install-facts.ts';
import { INSTALL_ANCHORS } from '../src/lib/anchors.ts';

test('each platform has one record: the terms and an address of a source; «Ставится в …» stands on those whose installation ran, with a version, «Работает в …» where the skill answered too', () => {
  assert.deepEqual(Object.keys(CHECKS), [...INSTALL_ANCHORS]);
  for (const [id, c] of Object.entries(CHECKS)) {
    assert.ok(c.terms.length > 10, id);
    assert.ok(c.sources.length > 0 && c.sources.every((s) => new URL(s).protocol === 'https:'), id);
    if (c.ran) assert.match(c.ran, /^[A-Z].* \d+\.\d+\.\d+$/, id);
    assert.doesNotMatch(c.note ?? '', /[Рр]аботает/, `${id}: only a run says that it works`);
  }
  // The four runs of 25.12.2026 (the head of the file). A fifth is added here together with its run, never without it.
  assert.deepEqual(Object.keys(CHECKS).filter((id) => CHECKS[id].ran), ['claude-code', 'chatgpt', 'gemini', 'antigravity']);
  // An installation that ended with 0 is not an answer: step 3 was run in Claude Code alone.
  assert.deepEqual(Object.keys(CHECKS).filter((id) => CHECKS[id].answered), ['claude-code']);
  assert.match(CHECKED_ON, /^\d{4}-\d{2}-\d{2}$/);
});

test('the terms name the tariff where one is needed, before the first step', () => {
  assert.match(CHECKS.notion.terms, /Business.*Enterprise/);
  assert.match(CHECKS['claude-ai'].terms, /бесплатный/);
  assert.match(CHECKS.chatgpt.terms, /регион/);
  assert.match(CHECKS.gemini.terms, /личные аккаунты/);
});

test('a command without a run is listed with its reason; a command ahead of the guide always has a run', () => {
  for (const id of Object.keys({ ...NOT_RUN, ...ASKS })) assert.ok(id in COMMANDS, id);
  for (const id of AHEAD_OF_GUIDE) assert.equal(NOT_RUN[id], undefined, `${id} is neither in the guide nor run`);
});

test('the pinned commands name the tag of a release that CHANGELOG.md has', { skip: !existsSync(new URL('../plugin-src/CHANGELOG.md', import.meta.url)) }, () => {
  const log = readFileSync(new URL('../plugin-src/CHANGELOG.md', import.meta.url), 'utf8');
  assert.ok(log.includes(`## [${RELEASE}] - `));
  for (const id of ['claudePin', 'codexPin', 'skillsPin']) assert.ok(COMMANDS[id][0].includes(`v${RELEASE}`), id);
});
