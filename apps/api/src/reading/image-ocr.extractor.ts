import { createWorker } from 'tesseract.js';
import type { ExtractedPage } from './text-extractor';

let workerPromise: ReturnType<typeof createWorker> | null = null;

async function getWorker() {
  workerPromise ??= createWorker('fra');
  return workerPromise;
}

/** OCR d'une image (une page). Réutilise un worker Tesseract dans le process. */
export async function extractImageText(
  bytes: Buffer,
): Promise<ExtractedPage[]> {
  const worker = await getWorker();
  const {
    data: { text },
  } = await worker.recognize(bytes);
  return [{ page: 1, text: text ?? '' }];
}
