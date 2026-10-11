import assert from 'node:assert/strict';
import test from 'node:test';
import { answerBlocks } from '../lib/answer-text.ts';

test('turns markdown emphasis into strong spans', () => {
  const blocks = answerBlocks(
    'Une **facture d’électricité** et une __facture d’eau__.',
  );
  assert.deepEqual(blocks, [
    {
      kind: 'paragraph',
      spans: [
        { kind: 'text', text: 'Une ' },
        { kind: 'strong', text: 'facture d’électricité' },
        { kind: 'text', text: ' et une ' },
        { kind: 'strong', text: 'facture d’eau' },
        { kind: 'text', text: '.' },
      ],
    },
  ]);
});

test('groups bullet lines into a list and keeps the rest as paragraphs', () => {
  const blocks = answerBlocks(
    'Voici les pièces :\n\n- Bail [1]\n* Quittance [2]\n\nRien d’autre.',
  );
  assert.equal(blocks.length, 3);
  assert.equal(blocks[0]?.kind, 'paragraph');
  assert.equal(blocks[1]?.kind, 'list');
  if (blocks[1]?.kind === 'list') {
    assert.deepEqual(
      blocks[1].items.map((item) => item.map((span) => span.text).join('')),
      ['Bail [1]', 'Quittance [2]'],
    );
  }
  assert.equal(blocks[2]?.kind, 'paragraph');
});

test('turns [n] into citations only for passages that exist', () => {
  const blocks = answerBlocks('Trois mois [1], payé [2, 3]. Voir [9].', 3);
  assert.equal(blocks[0]?.kind, 'paragraph');
  if (blocks[0]?.kind === 'paragraph') {
    assert.deepEqual(
      blocks[0].spans.filter((span) => span.kind === 'cite'),
      [
        { kind: 'cite', n: 1 },
        { kind: 'cite', n: 2 },
        { kind: 'cite', n: 3 },
      ],
    );
    assert.ok(
      blocks[0].spans.some(
        (span) => span.kind === 'text' && span.text.includes('[9]'),
      ),
    );
  }
});

test('does not treat a bold opening as a bullet', () => {
  const blocks = answerBlocks('**Préavis** de trois mois [1].');
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0]?.kind, 'paragraph');
});
