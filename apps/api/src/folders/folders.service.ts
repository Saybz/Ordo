import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  CreateFolderRequest,
  FolderDetail,
  FolderSummary,
  UpdateFolderRequest,
} from '@ordo/shared-types';
import { PrismaService } from '../prisma/prisma.service';

type Tx = {
  folder: PrismaService['folder'];
  document: PrismaService['document'];
  documentFolder: PrismaService['documentFolder'];
};

@Injectable()
export class FoldersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    ownerId: string,
    dto: CreateFolderRequest,
  ): Promise<FolderSummary> {
    const name = dto.name.trim();
    const parentId = dto.parentId ?? null;
    if (parentId) {
      await this.requireOwnedFolder(ownerId, parentId);
    }

    const folder = await this.prisma.folder.create({
      data: { ownerId, name, parentId },
    });
    return this.toSummary(folder);
  }

  async list(ownerId: string): Promise<FolderSummary[]> {
    const folders = await this.prisma.folder.findMany({
      where: { ownerId },
      select: { id: true, name: true, parentId: true, updatedAt: true },
      orderBy: { name: 'asc' },
    });
    return folders.map((f) => this.toSummary(f));
  }

  async get(ownerId: string, folderId: string): Promise<FolderDetail> {
    const folder = await this.prisma.folder.findFirst({
      where: { id: folderId, ownerId },
      select: {
        id: true,
        name: true,
        parentId: true,
        updatedAt: true,
        children: {
          select: {
            id: true,
            name: true,
            parentId: true,
            updatedAt: true,
          },
          orderBy: { name: 'asc' },
        },
        documents: {
          select: {
            document: {
              select: {
                id: true,
                title: true,
                readingStatus: true,
                favori: true,
                mimeType: true,
                sizeBytes: true,
                originalFilename: true,
                createdAt: true,
                updatedAt: true,
                deletedAt: true,
              },
            },
          },
        },
      },
    });
    if (!folder) {
      throw new NotFoundException('Folder not found');
    }

    return {
      id: folder.id,
      name: folder.name,
      parentId: folder.parentId,
      updatedAt: folder.updatedAt.toISOString(),
      children: folder.children.map((c) => this.toSummary(c)),
      documents: folder.documents
        .filter((link) => link.document.deletedAt === null)
        .map((link) => ({
          id: link.document.id,
          title: link.document.title,
          readingStatus: link.document.readingStatus,
          favori: link.document.favori,
          mimeType: link.document.mimeType,
          sizeBytes: link.document.sizeBytes,
          originalFilename: link.document.originalFilename,
          createdAt: link.document.createdAt.toISOString(),
          updatedAt: link.document.updatedAt.toISOString(),
        })),
    };
  }

  async update(
    ownerId: string,
    folderId: string,
    dto: UpdateFolderRequest,
  ): Promise<FolderSummary> {
    const folder = await this.requireOwnedFolder(ownerId, folderId);

    const data: { name?: string; parentId?: string | null } = {};
    if (dto.name !== undefined) {
      data.name = dto.name.trim();
    }
    if (dto.parentId !== undefined) {
      const parentId = dto.parentId;
      if (parentId === folderId) {
        throw new BadRequestException('Folder cannot be its own parent');
      }
      if (parentId !== null) {
        await this.requireOwnedFolder(ownerId, parentId);
        const subtreeIds = await this.collectSubtreeIds(
          this.prisma,
          ownerId,
          folderId,
        );
        if (subtreeIds.includes(parentId)) {
          throw new BadRequestException(
            'Cannot move a Folder under its own descendant',
          );
        }
      }
      data.parentId = parentId;
    }

    if (Object.keys(data).length === 0) {
      return this.toSummary(folder);
    }

    const updated = await this.prisma.folder.update({
      where: { id: folderId },
      data,
    });
    return this.toSummary(updated);
  }

  async delete(ownerId: string, folderId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const root = await tx.folder.findFirst({
        where: { id: folderId, ownerId },
      });
      if (!root) {
        throw new NotFoundException('Folder not found');
      }

      const subtreeIds = await this.collectSubtreeIds(tx, ownerId, folderId);
      const exclusiveIds = await this.findExclusiveDocumentIds(tx, subtreeIds);

      if (exclusiveIds.length > 0) {
        await tx.document.updateMany({
          where: {
            id: { in: exclusiveIds },
            ownerId,
            deletedAt: null,
          },
          data: { deletedAt: new Date() },
        });
      }

      for (const id of [...subtreeIds].reverse()) {
        await tx.folder.delete({ where: { id } });
      }
    });
  }

  private async requireOwnedFolder(
    ownerId: string,
    folderId: string,
  ): Promise<{
    id: string;
    name: string;
    parentId: string | null;
    updatedAt: Date;
  }> {
    const folder = await this.prisma.folder.findFirst({
      where: { id: folderId, ownerId },
      select: { id: true, name: true, parentId: true, updatedAt: true },
    });
    if (!folder) {
      throw new NotFoundException('Folder not found');
    }
    return folder;
  }

  private async collectSubtreeIds(
    client: Pick<Tx, 'folder'> | PrismaService,
    ownerId: string,
    rootId: string,
  ): Promise<string[]> {
    const ids = [rootId];
    let frontier = [rootId];
    while (frontier.length > 0) {
      const children = await client.folder.findMany({
        where: { ownerId, parentId: { in: frontier } },
        select: { id: true },
      });
      frontier = children.map((c) => c.id);
      ids.push(...frontier);
    }
    return ids;
  }

  private async findExclusiveDocumentIds(
    tx: Pick<Tx, 'documentFolder'>,
    subtreeIds: string[],
  ): Promise<string[]> {
    const linked = await tx.documentFolder.findMany({
      where: { folderId: { in: subtreeIds } },
      select: { documentId: true },
    });
    const candidateIds = [...new Set(linked.map((l) => l.documentId))];
    if (candidateIds.length === 0) {
      return [];
    }

    const allLinks = await tx.documentFolder.findMany({
      where: { documentId: { in: candidateIds } },
      select: { documentId: true, folderId: true },
    });

    const subtree = new Set(subtreeIds);
    const byDocument = new Map<string, string[]>();
    for (const link of allLinks) {
      const folders = byDocument.get(link.documentId) ?? [];
      folders.push(link.folderId);
      byDocument.set(link.documentId, folders);
    }

    const exclusive: string[] = [];
    for (const [documentId, folderIds] of byDocument) {
      if (folderIds.every((id) => subtree.has(id))) {
        exclusive.push(documentId);
      }
    }
    return exclusive;
  }

  private toSummary(folder: {
    id: string;
    name: string;
    parentId: string | null;
    updatedAt: Date;
  }): FolderSummary {
    return {
      id: folder.id,
      name: folder.name,
      parentId: folder.parentId,
      updatedAt: folder.updatedAt.toISOString(),
    };
  }
}
