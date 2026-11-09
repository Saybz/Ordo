import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  daysUntilDue,
  demarcheDueDotLabel,
  demarcheDueListLabel,
  demarcheDuePageLabel,
  demarcheDueUrgency,
  demarcheListUrgency,
} from '../lib/demarche-due.ts';

const noon = new Date('2026-10-16T12:00:00.000Z');

describe('daysUntilDue', () => {
  it('counts whole UTC calendar days', () => {
    assert.equal(daysUntilDue('2026-10-19', noon), 3);
    assert.equal(daysUntilDue('2026-10-16', noon), 0);
    assert.equal(daysUntilDue('2026-10-13', noon), -3);
  });

  it('rejects an invalid date', () => {
    assert.equal(daysUntilDue('2026-13-40', noon), null);
  });
});

describe('demarcheDueUrgency', () => {
  it('is overdue when the deadline has passed', () => {
    assert.equal(demarcheDueUrgency('2026-10-15', noon), 'overdue');
  });

  it('is soon within seven days inclusive', () => {
    assert.equal(demarcheDueUrgency('2026-10-16', noon), 'soon');
    assert.equal(demarcheDueUrgency('2026-10-23', noon), 'soon');
    assert.equal(demarcheDueUrgency('2026-10-24', noon), null);
  });

  it('is null without a deadline', () => {
    assert.equal(demarcheDueUrgency(null, noon), null);
  });
});

describe('demarcheDueDotLabel', () => {
  it('names overdue and remaining days', () => {
    assert.equal(
      demarcheDueDotLabel('2026-10-10', noon),
      'Date limite dépassée',
    );
    assert.equal(
      demarcheDueDotLabel('2026-10-19', noon),
      'Date limite dans 3 jours',
    );
    assert.equal(
      demarcheDueDotLabel('2026-10-16', noon),
      "Date limite aujourd'hui",
    );
    assert.equal(demarcheDueDotLabel('2026-10-17', noon), 'Date limite demain');
  });
});

describe('demarcheDuePageLabel', () => {
  it('phrases relative deadlines for the Demarche page', () => {
    assert.equal(
      demarcheDuePageLabel('2026-10-13', noon),
      'dépassée depuis 3 jours',
    );
    assert.equal(
      demarcheDuePageLabel('2026-10-15', noon),
      'dépassée depuis 1 jour',
    );
    assert.equal(demarcheDuePageLabel('2026-10-28', noon), 'dans 12 jours');
    assert.equal(demarcheDuePageLabel(null, noon), null);
  });
});

describe('demarcheDueListLabel', () => {
  it('keeps list deadlines short', () => {
    assert.equal(demarcheDueListLabel('2026-10-13', noon), 'Dépassée · 3 j');
    assert.equal(demarcheDueListLabel('2026-10-16', noon), 'Aujourd’hui');
    assert.equal(demarcheDueListLabel('2026-10-17', noon), 'Demain');
    assert.equal(demarcheDueListLabel('2026-11-10', noon), 'Dans 25 j');
    assert.equal(demarcheDueListLabel(null, noon), 'Sans date');
  });
});

describe('demarcheListUrgency', () => {
  it('prefers overdue over soon', () => {
    assert.equal(
      demarcheListUrgency(['2026-10-20', '2026-10-10'], noon),
      'overdue',
    );
    assert.equal(demarcheListUrgency(['2026-10-20', null], noon), 'soon');
    assert.equal(demarcheListUrgency([null, '2026-11-01'], noon), null);
  });
});
