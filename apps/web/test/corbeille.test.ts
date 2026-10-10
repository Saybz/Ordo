import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { corbeilleOriginLabel, purgeDelayLabel } from '../lib/corbeille.ts';

describe('corbeilleOriginLabel', () => {
  it('names the origin Folder, or the root when there is none', () => {
    assert.equal(corbeilleOriginLabel('Logement'), 'Logement');
    assert.equal(corbeilleOriginLabel(null), 'Mes documents');
  });
});

describe('purgeDelayLabel', () => {
  const now = new Date('2026-10-10T12:00:00.000Z');

  it('counts whole days left, rounded up', () => {
    assert.equal(
      purgeDelayLabel('2026-11-09T08:00:00.000Z', now),
      'Supprimé définitivement dans 30 jours',
    );
  });

  it('says tomorrow for the last day', () => {
    assert.equal(
      purgeDelayLabel('2026-10-11T06:00:00.000Z', now),
      'Supprimé définitivement demain',
    );
  });

  it('flags a past purge date as imminent', () => {
    assert.equal(
      purgeDelayLabel('2026-10-09T12:00:00.000Z', now),
      'Suppression définitive imminente',
    );
  });
});
