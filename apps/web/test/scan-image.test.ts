import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clampCrop, isProbablyHeic } from '../lib/scan/image.ts';

describe('clampCrop', () => {
  it('keeps a valid rect', () => {
    assert.deepEqual(clampCrop({ x: 0.1, y: 0.2, w: 0.5, h: 0.4 }), {
      x: 0.1,
      y: 0.2,
      w: 0.5,
      h: 0.4,
    });
  });

  it('clamps overflow and enforces a minimum size', () => {
    const out = clampCrop({ x: -1, y: 0.9, w: 2, h: 0.01 });
    assert.equal(out.x, 0);
    assert.ok(out.w <= 1);
    assert.ok(out.h >= 0.05);
  });
});

describe('isProbablyHeic', () => {
  it('detects mime and extension', () => {
    assert.equal(
      isProbablyHeic(new File([], 'a.heic', { type: 'image/heic' })),
      true,
    );
    assert.equal(isProbablyHeic(new File([], 'shot.HEIF', { type: '' })), true);
    assert.equal(
      isProbablyHeic(new File([], 'a.jpg', { type: 'image/jpeg' })),
      false,
    );
  });
});
