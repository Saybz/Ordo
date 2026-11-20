import { createCanvas } from '@napi-rs/canvas';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { compressPdf } from './compress-pdf';
import { resetGhostscriptAvailabilityCache } from './compress-pdf-ghostscript';

describe('compressPdf seam', () => {
  const prev = process.env.ORDO_COMPRESS_ENGINE;

  afterEach(() => {
    if (prev === undefined) delete process.env.ORDO_COMPRESS_ENGINE;
    else process.env.ORDO_COMPRESS_ENGINE = prev;
    resetGhostscriptAvailabilityCache();
  });

  it('falls back to images when Ghostscript is forced off', async () => {
    process.env.ORDO_COMPRESS_ENGINE = 'images';
    resetGhostscriptAvailabilityCache();

    const canvas = createCanvas(800, 600);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ccc';
    ctx.fillRect(0, 0, 800, 600);
    const jpeg = canvas.toBuffer('image/jpeg', 0.95);

    const doc = await PDFDocument.create();
    const page = doc.addPage([200, 150]);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    page.drawText('Seam', { x: 10, y: 120, size: 12, font });
    const image = await doc.embedJpg(jpeg);
    page.drawImage(image, { x: 10, y: 10, width: 180, height: 100 });
    const source = Buffer.from(await doc.save());

    const out = await compressPdf(source, 'beaucoup');
    expect(out.subarray(0, 4).toString('latin1')).toBe('%PDF');
    expect(out.length).toBeLessThan(source.length);
  });

  it('never returns a larger PDF than the source', async () => {
    delete process.env.ORDO_COMPRESS_ENGINE;
    resetGhostscriptAvailabilityCache();

    const doc = await PDFDocument.create();
    const page = doc.addPage([200, 100]);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    page.drawText('tiny', { x: 10, y: 50, size: 12, font });
    const source = Buffer.from(await doc.save());
    expect(source.length).toBeLessThan(2_000);

    const out = await compressPdf(source, 'beaucoup');
    expect(out.length).toBeLessThanOrEqual(source.length);
  }, 30_000);
});
