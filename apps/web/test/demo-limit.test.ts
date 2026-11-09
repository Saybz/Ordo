import assert from 'node:assert/strict';
import test from 'node:test';
import {
  demoLimitBody,
  demoLimitFromError,
  formatRetryLabel,
} from '../lib/demo-limit.ts';

test('reads demo limit extras from a 429-shaped error', () => {
  const err = {
    status: 429,
    code: 'demo_llm_ip' as const,
    retryAfterSeconds: 42,
  };
  assert.deepEqual(demoLimitFromError(err), {
    code: 'demo_llm_ip',
    retryAfterSeconds: 42,
  });
});

test('ignores unrelated errors', () => {
  assert.equal(demoLimitFromError(new Error('x')), null);
  assert.equal(demoLimitFromError({ status: 500 }), null);
});

test('formats retry labels', () => {
  assert.equal(formatRetryLabel(12), 'Réessayez dans 12 s.');
  assert.match(formatRetryLabel(90), /min/);
});

test('sounds like a limit not a crash', () => {
  assert.match(demoLimitBody('demo_llm_ip'), /pas un problème/);
});
