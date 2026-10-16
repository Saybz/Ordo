import { CompositeTextExtractor } from './composite-text.extractor';
import * as imageOcr from './image-ocr.extractor';
import * as pdfRenderer from './pdf-page-renderer';
import * as pdfText from './pdf-text.extractor';

jest.mock('./pdf-text.extractor');
jest.mock('./pdf-page-renderer');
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
    expect(pdfRenderer.renderPdfPage).not.toHaveBeenCalled();
    expect(imageOcr.recognizeImage).not.toHaveBeenCalled();
  });

  it('OCRs a scanned PDF page that has no text layer', async () => {
    (pdfText.extractPdfText as jest.Mock).mockResolvedValue([
      { page: 1, text: '  \n' },
    ]);
    const rendered = Buffer.from('png-page-1');
    (pdfRenderer.renderPdfPage as jest.Mock).mockResolvedValue(rendered);
    (imageOcr.recognizeImage as jest.Mock).mockResolvedValue('bail scanné');
    const bytes = Buffer.from('%PDF');

    await expect(extractor.extract(bytes, 'application/pdf')).resolves.toEqual([
      { page: 1, text: 'bail scanné' },
    ]);
    expect(pdfRenderer.renderPdfPage).toHaveBeenCalledWith(bytes, 1);
    expect(imageOcr.recognizeImage).toHaveBeenCalledWith(rendered);
  });

  it('keeps native pages and OCRs only the empty ones in a mixed PDF', async () => {
    (pdfText.extractPdfText as jest.Mock).mockResolvedValue([
      { page: 1, text: 'page native' },
      { page: 2, text: '' },
      { page: 3, text: 'autre page native' },
    ]);
    (pdfRenderer.renderPdfPage as jest.Mock).mockResolvedValue(
      Buffer.from('png'),
    );
    (imageOcr.recognizeImage as jest.Mock).mockResolvedValue('annexe scannée');
    const bytes = Buffer.from('%PDF');

    await expect(extractor.extract(bytes, 'application/pdf')).resolves.toEqual([
      { page: 1, text: 'page native' },
      { page: 2, text: 'annexe scannée' },
      { page: 3, text: 'autre page native' },
    ]);
    expect(pdfRenderer.renderPdfPage).toHaveBeenCalledTimes(1);
    expect(pdfRenderer.renderPdfPage).toHaveBeenCalledWith(bytes, 2);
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
