import { previewStorageKey } from './document-preview-image';

describe('previewStorageKey', () => {
  it('derives a sibling object next to the document bytes', () => {
    expect(previewStorageKey('users/u1/documents/d1')).toBe(
      'users/u1/documents/d1.apercu.jpg',
    );
  });
});
