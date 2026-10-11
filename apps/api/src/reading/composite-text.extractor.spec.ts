import { CompositeTextExtractor } from './composite-text.extractor';
import * as imageOcr from './image-ocr.extractor';
import * as pdfText from './pdf-text.extractor';

jest.mock('./pdf-text.extractor');
jest.mock('./image-ocr.extractor');

describe('CompositeTextExtractor', () => {
  const extractor = new CompositeTextExtractor();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('routes PDF bytes to the PDF text extractor', async () => {
    (pdfText.extractPdfText as jest.Mock).mockResolvedValue([
      { page: 1, text: 'contrat' },
    ]);
    const bytes = Buffer.from('%PDF');

    await expect(extractor.extract(bytes, 'application/pdf')).resolves.toEqual([
      { page: 1, text: 'contrat' },
    ]);
    expect(pdfText.extractPdfText).toHaveBeenCalledWith(bytes);
    expect(imageOcr.extractImageText).not.toHaveBeenCalled();
  });

  it('routes image bytes to OCR', async () => {
    (imageOcr.extractImageText as jest.Mock).mockResolvedValue([
      { page: 1, text: 'facture' },
    ]);
    const bytes = Buffer.from('png');

    await expect(extractor.extract(bytes, 'image/png')).resolves.toEqual([
      { page: 1, text: 'facture' },
    ]);
    expect(imageOcr.extractImageText).toHaveBeenCalledWith(bytes);
  });

  it('returns no pages for an unsupported mime', async () => {
    await expect(
      extractor.extract(Buffer.from('x'), 'text/plain'),
    ).resolves.toEqual([]);
    expect(pdfText.extractPdfText).not.toHaveBeenCalled();
    expect(imageOcr.extractImageText).not.toHaveBeenCalled();
  });
});
