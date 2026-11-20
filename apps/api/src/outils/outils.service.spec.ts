import { BadRequestException, NotFoundException } from '@nestjs/common';
import { OutilsService } from './outils.service';

jest.mock('./stamp-signature', () => ({
  stampSignatureOnPdf: jest.fn(() =>
    Promise.resolve(Buffer.from('signed-pdf')),
  ),
}));
jest.mock('./compress-pdf', () => ({
  compressPdf: jest.fn(() => Promise.resolve(Buffer.from('small'))),
}));

import { compressPdf } from './compress-pdf';
import { stampSignatureOnPdf } from './stamp-signature';

const pdfDoc = {
  id: 'd1',
  title: 'Bail',
  originalFilename: 'bail.pdf',
  folderId: 'f1',
  mimeType: 'application/pdf',
  sizeBytes: 1000,
  storageKey: 'users/u1/documents/d1',
};

describe('OutilsService', () => {
  const prisma = {
    document: { findFirst: jest.fn() },
  };
  const storage = { getObject: jest.fn() };
  const documents = { createFromBuffer: jest.fn() };
  const signatures = { readPng: jest.fn() };
  const service = new OutilsService(
    prisma as never,
    storage as never,
    documents as never,
    signatures as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.document.findFirst.mockResolvedValue(pdfDoc);
    storage.getObject.mockResolvedValue(Buffer.from('source-pdf-bytes!!!!'));
    signatures.readPng.mockResolvedValue({
      buffer: Buffer.from('sig'),
      width: 10,
      height: 4,
      label: 'Main',
    });
    documents.createFromBuffer.mockResolvedValue({ id: 'd2', title: 'ok' });
  });

  it('signs a owned PDF into a new Document', async () => {
    const result = await service.signer('u1', 'd1', 's1', [
      { page: 1, x: 0.1, y: 0.1, width: 0.2, height: 0.05 },
    ]);
    expect(stampSignatureOnPdf).toHaveBeenCalled();
    expect(documents.createFromBuffer).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({
        title: 'Bail (signé)',
        folderId: 'f1',
      }),
    );
    expect(result.sizeBytesAfter).toBe(Buffer.from('signed-pdf').length);
  });

  it('compresses a owned PDF into a smaller Document', async () => {
    (compressPdf as jest.Mock).mockResolvedValueOnce(Buffer.from('tiny'));
    const result = await service.compresser('u1', 'd1', 'moyen');
    expect(compressPdf).toHaveBeenCalled();
    expect(documents.createFromBuffer).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({
        title: 'Bail (compressé · moyenne)',
      }),
    );
    expect(result.sizeBytesBefore).toBe(1000);
  });

  it('rejects missing or non-PDF documents', async () => {
    prisma.document.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.compresser('u1', 'missing', 'peu'),
    ).rejects.toBeInstanceOf(NotFoundException);
    prisma.document.findFirst.mockResolvedValueOnce({
      ...pdfDoc,
      mimeType: 'image/png',
    });
    await expect(service.compresser('u1', 'd1', 'peu')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects compression that does not shrink or exceeds limit', async () => {
    (compressPdf as jest.Mock).mockResolvedValueOnce(
      Buffer.alloc(20 * 1024 * 1024 + 1),
    );
    await expect(
      service.compresser('u1', 'd1', 'beaucoup'),
    ).rejects.toBeInstanceOf(BadRequestException);

    (compressPdf as jest.Mock).mockResolvedValueOnce(
      Buffer.from('source-pdf-bytes!!!!'),
    );
    await expect(service.compresser('u1', 'd1', 'peu')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('maps stamp failures to BadRequest', async () => {
    (stampSignatureOnPdf as jest.Mock).mockRejectedValueOnce(
      new Error('page out of range'),
    );
    await expect(
      service.signer('u1', 'd1', 's1', [
        { page: 9, x: 0, y: 0, width: 0.1, height: 0.1 },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
