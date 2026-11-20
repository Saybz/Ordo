import { PDFDocument } from 'pdf-lib';
import { stampSignatureOnPdf } from './stamp-signature';

async function blankPdf(pages = 2): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  for (let i = 0; i < pages; i += 1) {
    pdf.addPage([400, 600]);
  }
  return Buffer.from(await pdf.save());
}

/** PNG 1×1 opaque black. */
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

describe('stampSignatureOnPdf', () => {
  it('keeps page count after stamping', async () => {
    const source = await blankPdf(3);
    const out = await stampSignatureOnPdf(source, TINY_PNG, [
      { page: 1, x: 0.1, y: 0.7, width: 0.3, height: 0.1 },
      { page: 3, x: 0.5, y: 0.8, width: 0.2, height: 0.08 },
    ]);
    const stamped = await PDFDocument.load(out);
    expect(stamped.getPageCount()).toBe(3);
  });

  it('rejects page out of range', async () => {
    const source = await blankPdf(1);
    await expect(
      stampSignatureOnPdf(source, TINY_PNG, [
        { page: 2, x: 0.1, y: 0.1, width: 0.2, height: 0.1 },
      ]),
    ).rejects.toThrow(/out of range/);
  });

  it('rejects overflow', async () => {
    const source = await blankPdf(1);
    await expect(
      stampSignatureOnPdf(source, TINY_PNG, [
        { page: 1, x: 0.8, y: 0.1, width: 0.3, height: 0.1 },
      ]),
    ).rejects.toThrow(/overflows/);
  });
});
