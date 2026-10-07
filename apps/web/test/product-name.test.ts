import assert from 'node:assert/strict';
import test from 'node:test';
import { productName } from '../lib/product-name.ts';

test('the web app identifies itself as Ordo', () => {
  assert.equal(productName, 'Ordo');
});
