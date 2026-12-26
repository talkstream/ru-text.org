// The Russian lines of /changelog/: one for every release of CHANGELOG.md, and none for a release that is not there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHANGES } from '../src/data/changes-ru.ts';
import { versionsOf } from '../src/lib/plugin-facts.ts';

const versions = versionsOf(readFileSync(`${process.env.PLUGIN_DIR ?? './plugin-src'}/CHANGELOG.md`, 'utf8')).map((v) => v.version);

test('every release has its line, every line has its release', () => {
  assert.deepEqual(Object.keys(CHANGES).sort(), [...versions].sort());
});

test('a line is one or two sentences of Russian', () => {
  for (const [v, c] of Object.entries(CHANGES)) {
    assert.match(c.text, /^[А-ЯЁ«].*\.$/, v);
    assert.ok(c.text.length <= 200, `${v}: ${c.text.length}`);
  }
});
