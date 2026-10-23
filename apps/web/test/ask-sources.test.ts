import assert from 'node:assert/strict';
import test from 'node:test';
import {
  askHref,
  excerptParts,
  groupSourcesByDocument,
} from '../lib/ask-sources.ts';

const start = '\uE000';
const end = '\uE001';

test('groups passages by document and keeps the numbers sent to the model', () => {
  const groups = groupSourcesByDocument([
    {
      documentId: 'a',
      title: 'Bail',
      location: 'Logement',
      page: 1,
      excerpt: 'x',
    },
    { documentId: 'b', title: 'Taxe', location: null, page: 1, excerpt: 'y' },
    {
      documentId: 'a',
      title: 'Bail',
      location: 'Logement',
      page: 3,
      excerpt: 'z',
    },
  ]);
  assert.equal(groups.length, 2);
  assert.deepEqual(
    groups[0]?.passages.map((passage) => [passage.n, passage.page]),
    [
      [1, 1],
      [3, 3],
    ],
  );
  assert.equal(groups[1]?.passages[0]?.n, 2);
});

test('splits highlighted words without interpreting markup', () => {
  assert.deepEqual(excerptParts(`Le ${start}préavis${end} <b>est</b> court`), [
    { text: 'Le ', hit: false },
    { text: 'préavis', hit: true },
    { text: ' <b>est</b> court', hit: false },
  ]);
});

test('tolerates an unclosed or stray marker', () => {
  assert.deepEqual(excerptParts(`a${end} b ${start}c`), [
    { text: 'a b ', hit: false },
    { text: 'c', hit: true },
  ]);
});

test('starts a long excerpt shortly before the first highlighted word', () => {
  const parts = excerptParts(
    `euros. Charges provisionnelles : 70 euros par mois. Dépôt de garantie : 890 euros. ${start}Préavis${end} : trois mois.`,
  );
  assert.equal(parts[0]?.hit, false);
  assert.ok(parts[0]?.text.startsWith('…'));
  assert.ok((parts[0]?.text.length ?? 0) <= 41);
  assert.deepEqual(parts[1], { text: 'Préavis', hit: true });
});

test('builds the ask link only for a real question', () => {
  assert.equal(askHref(' a '), null);
  assert.equal(askHref(' loyer ? '), '/demander?q=loyer%20%3F');
  assert.equal(
    askHref('compare', { documentId: 'd1' }),
    '/demander?q=compare&doc=d1',
  );
});
