import { buildMinimalPdf } from './minimal-pdf';

describe('buildMinimalPdf', () => {
  it('returns a buffer that starts with a PDF header', () => {
    const pdf = buildMinimalPdf(['Ordo démo', 'Page 1']);
    expect(pdf.subarray(0, 5).toString('utf8')).toBe('%PDF-');
    expect(pdf.includes(Buffer.from('%%EOF'))).toBe(true);
  });
});
