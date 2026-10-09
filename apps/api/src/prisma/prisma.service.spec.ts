import { PrismaService } from './prisma.service';

describe('PrismaService', () => {
  it('connects on module init and disconnects on destroy', async () => {
    const prisma = new PrismaService();
    const connect = jest.spyOn(prisma, '$connect').mockResolvedValue();
    const disconnect = jest.spyOn(prisma, '$disconnect').mockResolvedValue();

    await prisma.onModuleInit();
    await prisma.onModuleDestroy();

    expect(connect).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it('exposes User, Document, Folder, DocumentFolder and Alerte delegates', () => {
    const prisma = new PrismaService();

    expect(prisma.user).toBeDefined();
    expect(prisma.document).toBeDefined();
    expect(prisma.folder).toBeDefined();
    expect(prisma.documentFolder).toBeDefined();
    expect(prisma.alerte).toBeDefined();
  });
});
