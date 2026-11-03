import assert from 'node:assert/strict';
import test from 'node:test';
import { corbeillePaths } from '../src/index.ts';

test('corbeille paths stay stable for web and API', () => {
  assert.equal(corbeillePaths.root, 'corbeille');
  assert.equal(corbeillePaths.restore('d1'), 'corbeille/d1/restore');
  assert.equal(corbeillePaths.vider, 'corbeille/vider');
  assert.equal(corbeillePaths.purge, 'internal/corbeille/purge');
});
