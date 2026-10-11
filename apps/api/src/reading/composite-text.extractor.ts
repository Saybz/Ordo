import { extractImageText } from './image-ocr.extractor';
import { extractPdfText } from './pdf-text.extractor';
import type { ExtractedPage, TextExtractor } from './text-extractor';

const IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);

/** Route PDF → couche texte, image → OCR. Mime inconnu → aucune page. */
export class CompositeTextExtractor implements TextExtractor {
  async extract(bytes: Buffer, mimeType: string): Promise<ExtractedPage[]> {
    if (mimeType === 'application/pdf') {
      return extractPdfText(bytes);
    }
    if (IMAGE_MIME.has(mimeType)) {
      return extractImageText(bytes);
    }
    return [];
  }
}
