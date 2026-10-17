import {
  collectAttachments,
  isAllowedMime,
  normalizeMime,
} from './gmail-parts';

describe('gmail-parts', () => {
  it('normalizes jpg and fills mime from the filename', () => {
    expect(normalizeMime('image/jpg', 'a.jpg')).toBe('image/jpeg');
    expect(normalizeMime('', 'facture.pdf')).toBe('application/pdf');
    expect(isAllowedMime('application/pdf')).toBe(true);
    expect(isAllowedMime('application/zip')).toBe(false);
  });

  it('collects nested attachments and skips nameless parts', () => {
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
              filename: 'scan.png',
              mimeType: 'image/png',
              body: { attachmentId: 'att2', size: 50 },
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
      },
      {
        attachmentId: 'att2',
        filename: 'scan.png',
        mimeType: 'image/png',
        size: 50,
      },
    ]);
  });
});
