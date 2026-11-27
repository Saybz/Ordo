import {
  buildRfc2822Mime,
  parseRecipients,
  sanitizeHeader,
  toGmailRaw,
} from './gmail-mime';

describe('gmail-mime', () => {
  it('strips CRLF from headers', () => {
    expect(sanitizeHeader('hi\r\nBcc: evil@x.com')).toBe('hi Bcc: evil@x.com');
  });

  it('parses and dedupes recipients', () => {
    expect(parseRecipients('ada@x.com; ADA@x.com, bob@y.com')).toEqual([
      'ada@x.com',
      'bob@y.com',
    ]);
    expect(parseRecipients('not-an-email, ok@z.com')).toEqual(['ok@z.com']);
  });

  it('builds multipart with attachment and base64url raw', () => {
    const mime = buildRfc2822Mime({
      from: 'me@gmail.com',
      to: ['you@example.com'],
      subject: 'Facture',
      body: 'Ci-joint.',
      attachments: [
        {
          filename: 'facture.pdf',
          mimeType: 'application/pdf',
          buffer: Buffer.from('%PDF-1.4'),
        },
      ],
    });
    const text = mime.toString('utf8');
    expect(text).toContain('To: you@example.com');
    expect(text).toContain('Subject: Facture');
    expect(text).toContain('Ci-joint.');
    expect(text).toContain('filename="facture.pdf"');
    expect(text).toContain('Content-Transfer-Encoding: base64');
    const raw = toGmailRaw(mime);
    expect(raw).not.toMatch(/[+/=]/);
  });
});
