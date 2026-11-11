import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  isLibraryReturnPath,
  parseReturnTo,
  returnPathFor,
  sanitizeReturnTo,
  withReturnTo,
} from '../lib/nav-return.ts';

describe('sanitizeReturnTo', () => {
  it('keeps relative app paths', () => {
    assert.equal(sanitizeReturnTo('/demarches/d1'), '/demarches/d1');
    assert.equal(sanitizeReturnTo('%2F'), '/');
  });

  it('rejects open redirects', () => {
    assert.equal(sanitizeReturnTo('https://evil.test'), null);
    assert.equal(sanitizeReturnTo('//evil.test'), null);
    assert.equal(sanitizeReturnTo('documents'), null);
  });
});

describe('parseReturnTo', () => {
  it('labels known surfaces', () => {
    assert.deepEqual(parseReturnTo('/'), { href: '/', label: 'Accueil' });
    assert.deepEqual(parseReturnTo('/demarches/abc'), {
      href: '/demarches/abc',
      label: 'Démarche',
    });
    assert.deepEqual(parseReturnTo('/documents/d1/comparer?avec=d2'), {
      href: '/documents/d1/comparer?avec=d2',
      label: 'Comparaison',
    });
  });

  it('rejects unknown or unsafe query', () => {
    assert.equal(parseReturnTo('/boite'), null);
    assert.equal(parseReturnTo('/demarches/abc?x=1'), null);
  });
});

describe('returnPathFor', () => {
  it('skips the document fiche itself', () => {
    assert.equal(returnPathFor('/documents/d1'), null);
    assert.equal(returnPathFor('/demarches/d1'), '/demarches/d1');
  });
});

describe('isLibraryReturnPath', () => {
  it('recognizes Mes documents and folders', () => {
    assert.equal(isLibraryReturnPath('/documents'), true);
    assert.equal(isLibraryReturnPath('/folders/f1'), true);
    assert.equal(isLibraryReturnPath('/demarches/d1'), false);
    assert.equal(isLibraryReturnPath('/'), false);
  });
});

describe('withReturnTo', () => {
  it('appends from without clobbering avec', () => {
    assert.equal(
      withReturnTo('/documents/d1/comparer?avec=d2', '/'),
      '/documents/d1/comparer?avec=d2&from=%2F',
    );
  });

  it('keeps an existing from', () => {
    assert.equal(
      withReturnTo('/documents/d1?from=%2F', '/demarches/x'),
      '/documents/d1?from=%2F',
    );
  });

  it('ignores an invalid return', () => {
    assert.equal(
      withReturnTo('/documents/d1', 'https://evil.test'),
      '/documents/d1',
    );
  });
});
