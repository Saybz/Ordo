import { PDFDocument } from 'pdf-lib';

/** Même plafond que l’API (`DocumentsService` / import). */
const SCAN_MAX_BYTES = 20 * 1024 * 1024;

/** Assemble des JPEG (un par page) en un seul PDF. */
export async function assembleScanPdf(
  pageJpegs: Blob[],
): Promise<{ bytes: Uint8Array; file: File }> {
  if (pageJpegs.length === 0) {
    throw new Error('Ajoutez au moins une page.');
  }

  const pdf = await PDFDocument.create();
  for (const blob of pageJpegs) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const image = await pdf.embedJpg(bytes);
    const page = pdf.addPage([image.width, image.height]);
    page.drawImage(image, {
      x: 0,
      y: 0,
      width: image.width,
      height: image.height,
    });
  }

  const bytes = await pdf.save();
  if (bytes.byteLength > SCAN_MAX_BYTES) {
    throw new Error(
      'Le scan dépasse 20 Mo. Retirez des pages ou reprenez des photos moins lourdes.',
    );
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const copy = new Uint8Array(bytes);
  const file = new File([copy], `scan-${stamp}.pdf`, {
    type: 'application/pdf',
  });
  return { bytes: copy, file };
}
