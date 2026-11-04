import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyDocumentEnhance,
  clampCrop,
  DOCUMENT_BRIGHTNESS,
  DOCUMENT_CONTRAST,
  enhanceChannel,
  isProbablyHeic,
} from '../lib/scan/image.ts';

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

describe('enhanceChannel', () => {
  it('keeps mid-grey roughly mid with default document preset', () => {
    const mid = enhanceChannel(128, DOCUMENT_CONTRAST, DOCUMENT_BRIGHTNESS);
    assert.equal(mid, 128 + DOCUMENT_BRIGHTNESS);
  });

  it('clamps to 0–255', () => {
    assert.equal(enhanceChannel(0, 2, -50), 0);
    assert.equal(enhanceChannel(255, 2, 50), 255);
  });
});

describe('applyDocumentEnhance', () => {
  it('mutates RGB, leaves alpha', () => {
    const data = new Uint8ClampedArray([40, 40, 40, 200, 200, 200, 200, 255]);
    const imageData = { data, width: 2, height: 1 } as ImageData;
    applyDocumentEnhance(imageData);
    assert.notEqual(data[0], 40);
    assert.equal(data[3], 200);
    assert.equal(data[7], 255);
  });
});
