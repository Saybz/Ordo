import { createCanvas } from '@napi-rs/canvas';
import { PDFDocument } from 'pdf-lib';
import {
  buildGhostscriptArgs,
  compressWithGhostscript,
  GS_COMPRESS_LEVELS,
  isGhostscriptAvailable,
  resetGhostscriptAvailabilityCache,
} from './compress-pdf-ghostscript';

describe('GS_COMPRESS_LEVELS', () => {
  it('maps peu / moyen / beaucoup to distinct presets', () => {
    expect(GS_COMPRESS_LEVELS.peu.pdfSettings).toBe('/printer');
    expect(GS_COMPRESS_LEVELS.moyen.pdfSettings).toBe('/ebook');
    expect(GS_COMPRESS_LEVELS.beaucoup.pdfSettings).toBe('/screen');
    expect(GS_COMPRESS_LEVELS.peu.dpi).toBeGreaterThan(
      GS_COMPRESS_LEVELS.moyen.dpi,
    );
    expect(GS_COMPRESS_LEVELS.moyen.dpi).toBeGreaterThan(
      GS_COMPRESS_LEVELS.beaucoup.dpi,
    );
    expect(GS_COMPRESS_LEVELS.peu.jpegq).toBeGreaterThan(
      GS_COMPRESS_LEVELS.moyen.jpegq,
    );
    expect(GS_COMPRESS_LEVELS.moyen.jpegq).toBeGreaterThan(
      GS_COMPRESS_LEVELS.beaucoup.jpegq,
    );
  });
});

describe('buildGhostscriptArgs', () => {
  it('forces JPEG re-encode and level preset', () => {
    const args = buildGhostscriptArgs('moyen', '/tmp/in.pdf', '/tmp/out.pdf');
    expect(args).toContain('-dSAFER');
    expect(args).toContain('-dPDFSETTINGS=/ebook');
    expect(args).toContain('-dPassThroughJPEGImages=false');
    expect(args).toContain(`-dJPEGQ=${GS_COMPRESS_LEVELS.moyen.jpegq}`);
    expect(args).toContain(
      `-dColorImageResolution=${GS_COMPRESS_LEVELS.moyen.dpi}`,
    );
    expect(args[args.length - 1]).toBe('/tmp/in.pdf');
  });
});

describe('isGhostscriptAvailable', () => {
  const prev = process.env.ORDO_COMPRESS_ENGINE;

  afterEach(() => {
    if (prev === undefined) delete process.env.ORDO_COMPRESS_ENGINE;
    else process.env.ORDO_COMPRESS_ENGINE = prev;
    resetGhostscriptAvailabilityCache();
  });

  it('respects ORDO_COMPRESS_ENGINE=images', async () => {
    process.env.ORDO_COMPRESS_ENGINE = 'images';
    resetGhostscriptAvailabilityCache();
    await expect(isGhostscriptAvailable()).resolves.toBe(false);
  });

  it('respects ORDO_COMPRESS_ENGINE=ghostscript', async () => {
    process.env.ORDO_COMPRESS_ENGINE = 'ghostscript';
    resetGhostscriptAvailabilityCache();
    await expect(isGhostscriptAvailable()).resolves.toBe(true);
  });
});

describe('compressWithGhostscript levels', () => {
  it('shrinks more with screen than printer on a large JPEG page', async () => {
    resetGhostscriptAvailabilityCache();
    delete process.env.ORDO_COMPRESS_ENGINE;
    if (!(await isGhostscriptAvailable())) {
      return;
    }

    const canvas = createCanvas(2400, 1600);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 2400, 1600);
    for (let y = 0; y < 1600; y += 2) {
      ctx.fillStyle = `rgb(${y % 255}, 40, ${(y * 5) % 255})`;
      ctx.fillRect(0, y, 2400, 1);
    }
    const jpeg = canvas.toBuffer('image/jpeg', 0.95);
    const doc = await PDFDocument.create();
    const page = doc.addPage([612, 792]);
    const image = await doc.embedJpg(jpeg);
    page.drawImage(image, { x: 0, y: 0, width: 612, height: 792 });
    const source = Buffer.from(await doc.save());

    const light = await compressWithGhostscript(source, 'peu');
    const strong = await compressWithGhostscript(source, 'beaucoup');
    expect(strong.length).toBeLessThan(light.length);
    expect(strong.length / light.length).toBeLessThan(0.85);
  }, 60_000);
});
