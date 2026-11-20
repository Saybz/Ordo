import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { comparisonHref } from '../lib/comparison-href.ts';

describe('comparisonHref', () => {
  it('builds a single avec query', () => {
    assert.equal(
      comparisonHref('d1', ['d2']),
      '/documents/d1/comparer?avec=d2',
    );
  });

  it('repeats avec for several documents', () => {
    assert.equal(
      comparisonHref('d1', ['d2', 'd3']),
      '/documents/d1/comparer?avec=d2&avec=d3',
    );
  });

  it('skips the anchor if passed among others', () => {
    assert.equal(
      comparisonHref('d1', ['d1', 'd2']),
      '/documents/d1/comparer?avec=d2',
    );
  });

  it('adds a sanitized focus', () => {
    assert.equal(
      comparisonHref('d1', ['d2'], '  cotisations et franchise  '),
      '/documents/d1/comparer?avec=d2&focus=cotisations+et+franchise',
    );
  });

  it('omits an empty focus', () => {
    assert.equal(
      comparisonHref('d1', ['d2'], '   '),
      '/documents/d1/comparer?avec=d2',
    );
  });
});
