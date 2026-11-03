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
          where: { deletedAt: null },
          select: {
            id: true,
            title: true,
            readingStatus: true,
            favori: true,
            mimeType: true,
            sizeBytes: true,
            originalFilename: true,
            folderId: true,
            openedAt: true,
            source: true,
            createdAt: true,
            updatedAt: true,
          },
          orderBy: { createdAt: 'desc' },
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
      documents: folder.documents.map((d) => ({
        ...d,
        openedAt: d.openedAt ? d.openedAt.toISOString() : null,
        createdAt: d.createdAt.toISOString(),
        updatedAt: d.updatedAt.toISOString(),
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

  /** ADR 003 + 004 : tous les Documents du sous-arbre partent en Corbeille, puis les Folders sont supprimés. */
  async delete(ownerId: string, folderId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const root = await tx.folder.findFirst({
        where: { id: folderId, ownerId },
      });
      if (!root) {
        throw new NotFoundException('Folder not found');
      }

      const subtreeIds = await this.collectSubtreeIds(tx, ownerId, folderId);

      await tx.document.updateMany({
        where: {
          ownerId,
          folderId: { in: subtreeIds },
          deletedAt: null,
        },
        data: { deletedAt: new Date() },
      });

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
