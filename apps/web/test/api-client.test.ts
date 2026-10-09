import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError, isUnauthorized } from '../lib/api/errors.ts';
import { getApiBaseUrl } from '../lib/api/config.ts';

test('ApiError exposes HTTP status', () => {
  const err = new ApiError(401, 'Session expirée. Reconnectez-vous.');
  assert.equal(err.status, 401);
  assert.equal(err.message, 'Session expirée. Reconnectez-vous.');
  assert.equal(isUnauthorized(err), true);
  assert.equal(isUnauthorized(new Error('nope')), false);
});

test('getApiBaseUrl defaults to local API port', () => {
  assert.equal(getApiBaseUrl(), 'http://localhost:3001');
});
