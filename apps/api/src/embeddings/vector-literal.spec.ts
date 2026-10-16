import { EMBEDDING_DIMENSIONS, toVectorLiteral } from './vector-literal';

describe('toVectorLiteral', () => {
  it('formats a full vector', () => {
    const values = Array.from(
      { length: EMBEDDING_DIMENSIONS },
      (_, i) => i / 10,
    );
    expect(toVectorLiteral(values)).toBe(`[${values.join(',')}]`);
  });

  it('rejects a truncated or non-finite vector', () => {
    expect(toVectorLiteral([0.1, 0.2])).toBeNull();
    const values = Array.from({ length: EMBEDDING_DIMENSIONS }, () => 0);
    values[3] = Number.NaN;
    expect(toVectorLiteral(values)).toBeNull();
  });
});
