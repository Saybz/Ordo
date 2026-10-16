import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isNavItemActive } from '../lib/nav-active.ts';

describe('isNavItemActive', () => {
  it('matches Accueil only on the exact root', () => {
    assert.equal(isNavItemActive('/', '/'), true);
    assert.equal(isNavItemActive('/', '/documents'), false);
  });

  it('keeps Mes documents active inside folders and document details', () => {
    assert.equal(isNavItemActive('/documents', '/documents'), true);
    assert.equal(isNavItemActive('/documents', '/documents/d1'), true);
    assert.equal(isNavItemActive('/documents', '/folders/f1'), true);
    assert.equal(isNavItemActive('/documents', '/favoris'), false);
    assert.equal(isNavItemActive('/documents', '/non-lus'), false);
    assert.equal(isNavItemActive('/documents', '/recents'), false);
  });

  it('matches Non lus without highlighting Mes documents', () => {
    assert.equal(isNavItemActive('/non-lus', '/non-lus'), true);
    assert.equal(isNavItemActive('/non-lus', '/documents'), false);
  });

  it('matches other sections by prefix', () => {
    assert.equal(isNavItemActive('/favoris', '/favoris'), true);
    assert.equal(isNavItemActive('/a-verifier', '/favoris'), false);
  });

  it('keeps Démarches active on the list and on a Demarche page', () => {
    assert.equal(isNavItemActive('/demarches', '/demarches'), true);
    assert.equal(isNavItemActive('/demarches', '/demarches/m1'), true);
    assert.equal(isNavItemActive('/demarches', '/documents'), false);
  });
});
