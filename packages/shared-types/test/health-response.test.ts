import assert from 'node:assert/strict';
import test from 'node:test';
import { buildHealthResponse } from '../src/index.ts';

test('a health response reports ok', () => {
  assert.deepEqual(buildHealthResponse(), { status: 'ok' });
});
