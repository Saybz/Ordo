import {
  collectAttachments,
  isAllowedMime,
  isMarketingImageName,
  MIN_IMAGE_BYTES,
  normalizeMime,
  shouldImportAttachment,
} from './gmail-parts';

describe('gmail-parts', () => {
  it('normalizes jpg and fills mime from the filename', () => {
    expect(normalizeMime('image/jpg', 'a.jpg')).toBe('image/jpeg');
    expect(normalizeMime('', 'facture.pdf')).toBe('application/pdf');
    expect(isAllowedMime('application/pdf')).toBe(true);
    expect(isAllowedMime('application/zip')).toBe(false);
  });

  it('collects nested attachments with disposition and Content-ID', () => {
    const refs = collectAttachments({
      mimeType: 'multipart/mixed',
      parts: [
        { mimeType: 'text/plain', body: { size: 12 } },
        {
          filename: 'avis.pdf',
          mimeType: 'application/pdf',
          body: { attachmentId: 'att1', size: 100 },
        },
        {
          mimeType: 'multipart/related',
          parts: [
            {
              filename: 'logo.png',
              mimeType: 'image/png',
              headers: [
                { name: 'Content-ID', value: '<logo@mail>' },
                { name: 'Content-Disposition', value: 'inline' },
              ],
              body: { attachmentId: 'att2', size: 1200 },
            },
            {
              filename: 'scan.png',
              mimeType: 'image/png',
              headers: [
                { name: 'Content-Disposition', value: 'attachment' },
              ],
              body: { attachmentId: 'att3', size: 80_000 },
            },
          ],
        },
      ],
    });
    expect(refs).toEqual([
      {
        attachmentId: 'att1',
        filename: 'avis.pdf',
        mimeType: 'application/pdf',
        size: 100,
        contentId: null,
        disposition: null,
      },
      {
        attachmentId: 'att2',
        filename: 'logo.png',
        mimeType: 'image/png',
        size: 1200,
        contentId: '<logo@mail>',
        disposition: 'inline',
      },
      {
        attachmentId: 'att3',
        filename: 'scan.png',
        mimeType: 'image/png',
        size: 80_000,
        contentId: null,
        disposition: 'attachment',
      },
    ]);
  });

  it('keeps PDFs even when small or oddly named', () => {
    expect(
      shouldImportAttachment({
        filename: 'logo.pdf',
        mimeType: 'application/pdf',
        size: 800,
        contentId: '<x>',
        disposition: 'inline',
      }),
    ).toBe(true);
  });

  it('rejects marketing images (inline, CID, small, name)', () => {
    expect(
      shouldImportAttachment({
        filename: 'photo.png',
        mimeType: 'image/png',
        size: 80_000,
        disposition: 'inline',
      }),
    ).toBe(false);
    expect(
      shouldImportAttachment({
        filename: 'photo.png',
        mimeType: 'image/png',
        size: 80_000,
        contentId: '<cid>',
      }),
    ).toBe(false);
    expect(
      shouldImportAttachment({
        filename: 'photo.png',
        mimeType: 'image/png',
        size: MIN_IMAGE_BYTES - 1,
      }),
    ).toBe(false);
    expect(
      shouldImportAttachment({
        filename: 'company-logo.png',
        mimeType: 'image/png',
        size: 80_000,
      }),
    ).toBe(false);
    expect(isMarketingImageName('facebook_icon.png')).toBe(true);
  });

  it('keeps a real photo attachment', () => {
    expect(
      shouldImportAttachment({
        filename: 'scan-caf.png',
        mimeType: 'image/png',
        size: MIN_IMAGE_BYTES + 10,
        disposition: 'attachment',
      }),
    ).toBe(true);
  });
});
