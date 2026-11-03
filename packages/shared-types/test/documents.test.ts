import assert from 'node:assert/strict';
import test from 'node:test';
import {
  askActionPaths,
  askPath,
  askQuestionLength,
  documentPaths,
  documentSearchQueryLength,
} from '../src/index.ts';

test('document paths stay stable for web and API', () => {
  assert.equal(documentPaths.root, 'documents');
  assert.equal(documentPaths.byId('d1'), 'documents/d1');
  assert.equal(documentPaths.download('d1'), 'documents/d1/download');
  assert.equal(documentPaths.fichier('d1'), 'documents/d1/fichier');
  assert.equal(documentPaths.copy('d1'), 'documents/d1/copy');
  assert.equal(documentPaths.relire('d1'), 'documents/d1/relire');
  assert.equal(documentPaths.decrire('d1'), 'documents/d1/decrire');
  assert.equal(documentPaths.redecrire('d1'), 'documents/d1/redecrire');
  assert.equal(documentPaths.comparer('d1'), 'documents/d1/comparer');
  assert.equal(
    documentPaths.ignorerFait('d1', 'f1'),
    'documents/d1/faits/f1/ignorer',
  );
  assert.equal(documentPaths.sansNotice, 'documents/sans-notice');
  assert.equal(documentPaths.avecNotice, 'documents/avec-notice');
  assert.equal(documentPaths.noticesRattraper, 'documents/notices/rattraper');
  assert.equal(documentPaths.recherche, 'documents/recherche');
  assert.equal(documentPaths.aRanger, 'documents/a-ranger');
  assert.equal(documentPaths.sansRangement, 'documents/sans-rangement');
  assert.equal(
    documentPaths.rangementsRattraper,
    'documents/rangements/rattraper',
  );
  assert.equal(documentPaths.ranger('d1'), 'documents/d1/ranger');
  assert.equal(
    documentPaths.ecarterRangement('d1'),
    'documents/d1/rangement/ecarter',
  );
});

test('search query bounds are shared by web and API', () => {
  assert.deepEqual(documentSearchQueryLength, { min: 2, max: 200 });
});

test('ask path and question bounds stay stable', () => {
  assert.equal(askPath, 'ask');
  assert.deepEqual(askQuestionLength, { min: 2, max: 500 });
});

test('ask action paths stay stable', () => {
  assert.equal(askActionPaths.propose, 'ask/actions/propose');
  assert.equal(askActionPaths.confirm, 'ask/actions/confirm');
});
