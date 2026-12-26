// The six pairs of /rules/: one an area, each passing the check, the four of rule-pairs.ts frozen at the text that was read. Typography has a
// table instead of a pair (tests/typography.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { OWN_PAIRS, RULE_PAIRS } from '../src/data/rule-pairs.ts';
import { RULES_ANCHORS } from '../src/lib/anchors.ts';
import { AREAS } from '../src/lib/copy.ts';
import { checkPairs } from '../src/lib/pairs.ts';

// A change of any pair is a new review: proofread it, then replace the hash.
const FROZEN = 'ebbfee13fa8f40741f06d5fee5bfdf12feb733162bbc1e2b98244feb06d97b77';

test('one pair for every area but typography, and nothing else', () => {
  assert.deepEqual(Object.keys(RULE_PAIRS).sort(), RULES_ANCHORS.filter((a) => a !== 'sources' && a !== 'typography').sort());
});

test('a pair stands in the area it names', () => {
  for (const [id, name] of AREAS.filter(([a]) => a !== 'typography')) assert.equal(RULE_PAIRS[id].area.replaceAll('\u00A0', ' '), name.replaceAll('\u00A0', ' '), id);
});

test('every pair passes the check against the plugin', () => {
  assert.deepEqual(checkPairs(Object.values(RULE_PAIRS), process.env.PLUGIN_DIR ?? './plugin-src'), []);
});

test('the four pairs of this page are frozen at their reviewed text', () => {
  assert.equal(createHash('sha256').update(JSON.stringify(OWN_PAIRS)).digest('hex'), FROZEN);
});
