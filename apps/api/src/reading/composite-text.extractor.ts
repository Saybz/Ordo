import { extractImageText, recognizeImage } from './image-ocr.extractor';
import { renderPdfPage } from './pdf-page-renderer';
import { extractPdfText } from './pdf-text.extractor';
import type { ExtractedPage, TextExtractor } from './text-extractor';

const IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);

/**
 * Route PDF → couche texte, image → OCR. Mime inconnu → aucune page.
 * Une page PDF sans couche texte (scan) est rendue puis passée à l'OCR.
 */
export class CompositeTextExtractor implements TextExtractor {
  async extract(bytes: Buffer, mimeType: string): Promise<ExtractedPage[]> {
    if (mimeType === 'application/pdf') {
      return this.extractPdf(bytes);
    }
    if (IMAGE_MIME.has(mimeType)) {
      return extractImageText(bytes);
    }
    return [];
  }

  private async extractPdf(bytes: Buffer): Promise<ExtractedPage[]> {
    const pages = await extractPdfText(bytes);
    const result: ExtractedPage[] = [];
    for (const page of pages) {
      if (page.text.trim().length > 0) {
        result.push(page);
        continue;
      }
      const image = await renderPdfPage(bytes, page.page);
      result.push({ page: page.page, text: await recognizeImage(image) });
    }
    return result;
  }
}
