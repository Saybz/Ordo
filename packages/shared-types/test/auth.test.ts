import assert from 'node:assert/strict';
import test from 'node:test';
import { authPaths, toAuthUser } from '../src/index.ts';

test('auth paths stay stable for web and API', () => {
  assert.equal(authPaths.register, 'auth/register');
  assert.equal(authPaths.login, 'auth/login');
  assert.equal(authPaths.logout, 'auth/logout');
  assert.equal(authPaths.me, 'auth/me');
});

test('toAuthUser only keeps public fields', () => {
  const user = toAuthUser({
    id: 'u1',
    email: 'a@example.com',
    displayName: 'Ada',
  });
  assert.deepEqual(user, {
    id: 'u1',
    email: 'a@example.com',
    displayName: 'Ada',
  });
  assert.equal('passwordHash' in user, false);
});
