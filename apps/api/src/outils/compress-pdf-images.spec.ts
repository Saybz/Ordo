import { createCanvas } from '@napi-rs/canvas';
import { PDFDocument, PDFName, PDFRawStream, StandardFonts } from 'pdf-lib';
import { COMPRESS_LEVELS, compressPdfImages } from './compress-pdf-images';

describe('COMPRESS_LEVELS (images fallback)', () => {
  it('maps peu / moyen / beaucoup to distinct quality and max edge', () => {
    expect(COMPRESS_LEVELS.peu.maxEdgePx).toBeGreaterThan(
      COMPRESS_LEVELS.moyen.maxEdgePx,
    );
    expect(COMPRESS_LEVELS.moyen.maxEdgePx).toBeGreaterThan(
      COMPRESS_LEVELS.beaucoup.maxEdgePx,
    );
    expect(COMPRESS_LEVELS.peu.quality).toBeGreaterThan(
      COMPRESS_LEVELS.moyen.quality,
    );
    expect(COMPRESS_LEVELS.moyen.quality).toBeGreaterThan(
      COMPRESS_LEVELS.beaucoup.quality,
    );
  });
});

describe('compressPdfImages', () => {
  async function pdfWithLargeJpeg(): Promise<{
    source: Buffer;
    jpegLen: number;
  }> {
    const canvas = createCanvas(2000, 1200);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 2000, 1200);
    for (let y = 0; y < 1200; y += 2) {
      ctx.fillStyle = `rgb(${y % 255}, ${(y * 3) % 255}, 40)`;
      ctx.fillRect(0, y, 2000, 1);
    }
    const jpeg = canvas.toBuffer('image/jpeg', 0.98);

    const doc = await PDFDocument.create();
    const page = doc.addPage([400, 300]);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    page.drawText('Texte vectoriel', { x: 24, y: 260, size: 18, font });
    const image = await doc.embedJpg(jpeg);
    page.drawImage(image, { x: 20, y: 20, width: 360, height: 200 });
    return { source: Buffer.from(await doc.save()), jpegLen: jpeg.length };
  }

  it('keeps vector text and shrinks a large embedded JPEG', async () => {
    const { source, jpegLen } = await pdfWithLargeJpeg();
    const compressed = await compressPdfImages(source, 'beaucoup');
    expect(compressed.length).toBeLessThan(source.length);

    const out = await PDFDocument.load(compressed);
    expect(out.getPage(0).getSize().width).toBe(400);

    let imageBytes = 0;
    for (const [, obj] of out.context.enumerateIndirectObjects()) {
      if (!(obj instanceof PDFRawStream)) continue;
      if (obj.dict.get(PDFName.of('Subtype')) !== PDFName.of('Image')) continue;
      imageBytes += obj.contents.length;
      expect(obj.dict.lookup(PDFName.of('Filter'))).toBe(
        PDFName.of('DCTDecode'),
      );
    }
    expect(imageBytes).toBeGreaterThan(0);
    expect(imageBytes).toBeLessThan(jpegLen);
  });

  it('shrinks more with beaucoup than with peu', async () => {
    const { source } = await pdfWithLargeJpeg();
    const light = await compressPdfImages(source, 'peu');
    const medium = await compressPdfImages(source, 'moyen');
    const strong = await compressPdfImages(source, 'beaucoup');
    expect(medium.length).toBeLessThan(light.length);
    expect(strong.length).toBeLessThan(medium.length);
    expect(strong.length / light.length).toBeLessThan(0.75);
  });
});
