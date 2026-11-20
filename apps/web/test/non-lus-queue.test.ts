import assert from 'node:assert/strict';
import test from 'node:test';
import { pickNextNonLuId } from '../lib/pick-next-non-lu.ts';

test('pickNextNonLuId skips the current document', () => {
  assert.equal(pickNextNonLuId(['a', 'b', 'c'], 'a'), 'b');
  assert.equal(pickNextNonLuId(['a', 'b'], 'b'), 'a');
  assert.equal(pickNextNonLuId(['a'], 'a'), null);
  assert.equal(pickNextNonLuId([], 'x'), null);
  assert.equal(pickNextNonLuId(['a', 'b'], null), 'a');
});
