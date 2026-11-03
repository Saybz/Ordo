import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  AddDemarcheDocumentRequest,
  CreateDemarcheRequest,
  DemarcheDetail,
  DemarcheDocumentSummary,
  DemarcheState,
  DemarcheSummary,
  UpdateDemarcheRequest,
} from '@ordo/shared-types';
import { AlertesService } from '../alertes/alertes.service';
import { toDocumentSummary } from '../documents/document-summary';
import { PrismaService } from '../prisma/prisma.service';
import { isIsoDate } from '../reading/parse-reading-alertes';

type DemarcheRow = {
  id: string;
  name: string;
  dueOn: Date | null;
  state: DemarcheState;
  updatedAt: Date;
  documentCount: number;
};

/** Compte les Documents liés hors Corbeille. */
const activeDocumentCount = {
  select: {
    documents: {
      where: { document: { deletedAt: null } },
    },
  },
} as const;

@Injectable()
export class DemarchesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly alertes: AlertesService,
  ) {}

  async create(
    ownerId: string,
    dto: CreateDemarcheRequest,
  ): Promise<DemarcheSummary> {
    const demarche = await this.prisma.demarche.create({
      data: {
        ownerId,
        name: dto.name.trim(),
        dueOn: toDueDate(dto.dueOn),
      },
    });
    return this.toSummary({ ...demarche, documentCount: 0 });
  }

  async list(ownerId: string): Promise<DemarcheSummary[]> {
    const demarches = await this.prisma.demarche.findMany({
      where: { ownerId },
      select: {
        id: true,
        name: true,
        dueOn: true,
        state: true,
        updatedAt: true,
        _count: activeDocumentCount,
      },
    });
    return demarches
      .slice()
      .sort(compareDemarches)
      .map((d) =>
        this.toSummary({
          id: d.id,
          name: d.name,
          dueOn: d.dueOn,
          state: d.state,
          updatedAt: d.updatedAt,
          documentCount: d._count.documents,
        }),
      );
  }

  async get(ownerId: string, demarcheId: string): Promise<DemarcheDetail> {
    const demarche = await this.prisma.demarche.findFirst({
      where: { id: demarcheId, ownerId },
      select: {
        id: true,
        name: true,
        dueOn: true,
        state: true,
        updatedAt: true,
        documents: {
          where: { document: { deletedAt: null } },
          orderBy: { addedAt: 'asc' },
          select: {
            addedAt: true,
            document: {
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
            },
          },
        },
      },
    });
    if (!demarche) {
      throw new NotFoundException('Demarche not found');
    }

    const documents: DemarcheDocumentSummary[] = demarche.documents.map(
      (link) => ({
        ...toDocumentSummary(link.document),
        addedAt: link.addedAt.toISOString(),
      }),
    );
    const alertes = await this.alertes.listOpenForDocuments(
      ownerId,
      documents.map((d) => d.id),
    );

    return {
      ...this.toSummary({
        id: demarche.id,
        name: demarche.name,
        dueOn: demarche.dueOn,
        state: demarche.state,
        updatedAt: demarche.updatedAt,
        documentCount: documents.length,
      }),
      documents,
      alertes,
    };
  }

  async update(
    ownerId: string,
    demarcheId: string,
    dto: UpdateDemarcheRequest,
  ): Promise<DemarcheSummary> {
    const demarche = await this.requireOwned(ownerId, demarcheId);

    const data: {
      name?: string;
      dueOn?: Date | null;
      state?: DemarcheState;
    } = {};
    if (dto.name !== undefined) {
      data.name = dto.name.trim();
    }
    if (dto.dueOn !== undefined) {
      data.dueOn = toDueDate(dto.dueOn);
    }
    if (dto.state !== undefined) {
      data.state = dto.state;
    }

    if (Object.keys(data).length === 0) {
      return this.toSummary(demarche);
    }

    const updated = await this.prisma.demarche.update({
      where: { id: demarcheId },
      data,
    });
    return this.toSummary({
      ...updated,
      documentCount: demarche.documentCount,
    });
  }

  /** Supprime la Démarche et ses liens. Aucun Document n'est touché. */
  async delete(ownerId: string, demarcheId: string): Promise<void> {
    await this.requireOwned(ownerId, demarcheId);
    await this.prisma.demarche.delete({ where: { id: demarcheId } });
  }

  async addDocument(
    ownerId: string,
    demarcheId: string,
    dto: AddDemarcheDocumentRequest,
  ): Promise<DemarcheDetail> {
    await this.requireOwned(ownerId, demarcheId);
    await this.requireOwnedActiveDocument(ownerId, dto.documentId);

    await this.prisma.demarcheDocument.upsert({
      where: {
        demarcheId_documentId: {
          demarcheId,
          documentId: dto.documentId,
        },
      },
      create: {
        demarcheId,
        documentId: dto.documentId,
      },
      update: {},
    });

    return this.get(ownerId, demarcheId);
  }

  async removeDocument(
    ownerId: string,
    demarcheId: string,
    documentId: string,
  ): Promise<DemarcheDetail> {
    await this.requireOwned(ownerId, demarcheId);

    const link = await this.prisma.demarcheDocument.findUnique({
      where: {
        demarcheId_documentId: { demarcheId, documentId },
      },
    });
    if (!link) {
      throw new NotFoundException('Document not found in Demarche');
    }

    await this.prisma.demarcheDocument.delete({
      where: {
        demarcheId_documentId: { demarcheId, documentId },
      },
    });

    return this.get(ownerId, demarcheId);
  }

  private async requireOwned(
    ownerId: string,
    demarcheId: string,
  ): Promise<DemarcheRow> {
    const demarche = await this.prisma.demarche.findFirst({
      where: { id: demarcheId, ownerId },
      select: {
        id: true,
        name: true,
        dueOn: true,
        state: true,
        updatedAt: true,
        _count: activeDocumentCount,
      },
    });
    if (!demarche) {
      throw new NotFoundException('Demarche not found');
    }
    return {
      id: demarche.id,
      name: demarche.name,
      dueOn: demarche.dueOn,
      state: demarche.state,
      updatedAt: demarche.updatedAt,
      documentCount: demarche._count.documents,
    };
  }

  private async requireOwnedActiveDocument(
    ownerId: string,
    documentId: string,
  ): Promise<void> {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, ownerId, deletedAt: null },
      select: { id: true },
    });
    if (!document) {
      throw new NotFoundException('Document not found');
    }
  }

  private toSummary(demarche: DemarcheRow): DemarcheSummary {
    return {
      id: demarche.id,
      name: demarche.name,
      dueOn: demarche.dueOn ? isoDate(demarche.dueOn) : null,
      state: demarche.state,
      updatedAt: demarche.updatedAt.toISOString(),
      documentCount: demarche.documentCount,
    };
  }
}

/** En cours d'abord, date la plus proche, puis sans date par nom ; terminées par nom. */
function compareDemarches(
  a: Pick<DemarcheRow, 'name' | 'dueOn' | 'state'>,
  b: Pick<DemarcheRow, 'name' | 'dueOn' | 'state'>,
): number {
  if (a.state !== b.state) {
    return a.state === 'en_cours' ? -1 : 1;
  }
  if (a.state === 'en_cours') {
    if (a.dueOn && b.dueOn) {
      const byDue = a.dueOn.getTime() - b.dueOn.getTime();
      if (byDue !== 0) return byDue;
    } else if (a.dueOn) {
      return -1;
    } else if (b.dueOn) {
      return 1;
    }
  }
  return a.name.localeCompare(b.name, 'fr');
}

function toDueDate(value: string | null | undefined): Date | null {
  if (value === undefined || value === null || value === '') return null;
  if (!isIsoDate(value)) return null;
  return new Date(`${value}T00:00:00.000Z`);
}

function isoDate(value: Date): string {
  const month = String(value.getUTCMonth() + 1).padStart(2, '0');
  const day = String(value.getUTCDate()).padStart(2, '0');
  return `${value.getUTCFullYear()}-${month}-${day}`;
}
