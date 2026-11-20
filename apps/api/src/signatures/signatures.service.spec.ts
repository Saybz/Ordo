import { BadRequestException, NotFoundException } from '@nestjs/common';
import { signatureLimits } from '@ordo/shared-types';
import { SignaturesService } from './signatures.service';

jest.mock('@napi-rs/canvas', () => ({
  loadImage: jest.fn(() => Promise.resolve({ width: 120, height: 40 })),
}));

const at = new Date('2026-11-20T10:00:00.000Z');
const atIso = at.toISOString();

describe('SignaturesService', () => {
  const prisma = {
    signature: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
  const storage = {
    putObject: jest.fn(),
    getObject: jest.fn(),
    deleteObject: jest.fn(),
    presignGetObject: jest.fn(),
  };
  const service = new SignaturesService(prisma as never, storage as never);

  const row = {
    id: 's1',
    ownerId: 'u1',
    label: 'Main',
    storageKey: 'users/u1/signatures/s1',
    mimeType: 'image/png',
    width: 120,
    height: 40,
    createdAt: at,
  };

  const pngFile = {
    originalname: 'sig.png',
    mimetype: 'image/png',
    size: 128,
    buffer: Buffer.from('fake-png'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('lists owner signatures as summaries', async () => {
    prisma.signature.findMany.mockResolvedValue([row]);
    await expect(service.list('u1')).resolves.toEqual([
      {
        id: 's1',
        label: 'Main',
        mimeType: 'image/png',
        width: 120,
        height: 40,
        createdAt: atIso,
      },
    ]);
  });

  it('creates a signature after validating png and quota', async () => {
    prisma.signature.count.mockResolvedValue(0);
    storage.putObject.mockResolvedValue(undefined);
    prisma.signature.create.mockResolvedValue(row);

    const result = await service.create('u1', pngFile, ' Main ');

    expect(storage.putObject).toHaveBeenCalled();
    expect(prisma.signature.create).toHaveBeenCalled();
    expect(result.label).toBe('Main');
  });

  it('rejects missing file, wrong mime, size and quota', async () => {
    await expect(service.create('u1', undefined)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      service.create('u1', { ...pngFile, mimetype: 'image/jpeg' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create('u1', {
        ...pngFile,
        size: signatureLimits.maxBytes + 1,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    prisma.signature.count.mockResolvedValue(signatureLimits.maxPerUser);
    await expect(service.create('u1', pngFile)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('updates label for an owned signature', async () => {
    prisma.signature.findFirst.mockResolvedValue(row);
    prisma.signature.update.mockResolvedValue({ ...row, label: 'Autre' });
    await expect(
      service.update('u1', 's1', { label: ' Autre ' }),
    ).resolves.toMatchObject({ label: 'Autre' });
  });

  it('rejects empty label and missing ownership on update', async () => {
    prisma.signature.findFirst.mockResolvedValue(row);
    await expect(
      service.update('u1', 's1', { label: '   ' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    prisma.signature.findFirst.mockResolvedValue(null);
    await expect(
      service.update('u1', 's1', { label: 'x' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('removes signature and best-effort deletes storage', async () => {
    prisma.signature.findFirst.mockResolvedValue(row);
    prisma.signature.delete.mockResolvedValue(row);
    storage.deleteObject.mockResolvedValue(undefined);
    await service.remove('u1', 's1');
    expect(prisma.signature.delete).toHaveBeenCalledWith({
      where: { id: 's1' },
    });
    expect(storage.deleteObject).toHaveBeenCalledWith(row.storageKey);
  });

  it('presigns download and reads png bytes', async () => {
    prisma.signature.findFirst.mockResolvedValue(row);
    storage.presignGetObject.mockReturnValue({
      url: 'https://example/s',
      expiresAt: at,
    });
    storage.getObject.mockResolvedValue(Buffer.from('png'));

    await expect(service.download('u1', 's1')).resolves.toEqual({
      url: 'https://example/s',
      expiresAt: atIso,
    });
    await expect(service.readPng('u1', 's1')).resolves.toEqual({
      buffer: Buffer.from('png'),
      width: 120,
      height: 40,
      label: 'Main',
    });
  });
});
