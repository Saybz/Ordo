import assert from 'node:assert/strict';
import test from 'node:test';
import { corbeillePaths } from '../src/index.ts';

test('corbeille purge path stays stable', () => {
  assert.equal(corbeillePaths.purge, 'internal/corbeille/purge');
});
