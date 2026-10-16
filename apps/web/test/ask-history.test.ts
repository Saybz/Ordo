import assert from 'node:assert/strict';
import test from 'node:test';
import {
  askHistoryLimit,
  clearAskHistory,
  historyMatching,
  nextAskHistory,
  readAskHistory,
  rememberAskQuestion,
  type AskHistoryStore,
} from '../lib/ask-history.ts';

function memory(): AskHistoryStore {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

test('keeps the latest question first and drops duplicates', () => {
  const history = nextAskHistory(['préavis', 'loyers'], '  Préavis  ');
  assert.deepEqual(history, ['Préavis', 'loyers']);
});

test('caps the history', () => {
  const start = Array.from({ length: askHistoryLimit }, (_, i) => `q${i}`);
  const next = nextAskHistory(start, 'nouvelle');
  assert.equal(next.length, askHistoryLimit);
  assert.equal(next[0], 'nouvelle');
  assert.equal(next.includes('q7'), false);
});

test('filters while typing and hides the exact current question', () => {
  const history = ['12 rue des Lilas', 'préavis du bail', 'taxe foncière'];
  assert.deepEqual(historyMatching(history, ''), history);
  assert.deepEqual(historyMatching(history, 'rue'), ['12 rue des Lilas']);
  assert.deepEqual(historyMatching(history, '12 rue des Lilas'), []);
});

test('reads and clears a browser store', () => {
  const store = memory();
  rememberAskQuestion('bail', store);
  rememberAskQuestion('a', store);
  assert.deepEqual(readAskHistory(store), ['bail']);
  clearAskHistory(store);
  assert.deepEqual(readAskHistory(store), []);
});
