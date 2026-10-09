import assert from 'node:assert/strict';
import test from 'node:test';
import { folderPaths } from '../src/index.ts';

test('folder paths stay stable for web and API', () => {
  assert.equal(folderPaths.root, 'folders');
  assert.equal(folderPaths.byId('f1'), 'folders/f1');
});
