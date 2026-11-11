import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  AddDemarcheDocumentRequest,
  CreateDemarcheRequest,
  CreateDemarcheStepRequest,
  DemarcheDetail,
  DemarcheDocumentSummary,
  DemarcheState,
  DemarcheStep,
  DemarcheSummary,
  DocumentDemarcheLink,
  DocumentDemarcheSuggestion,
  DocumentNotice,
  ReorderDemarcheStepsRequest,
  UpdateDemarcheRequest,
  UpdateDemarcheStepRequest,
} from '@ordo/shared-types';
import { demarcheStepLimit } from '@ordo/shared-types';
import { AlertesService } from '../alertes/alertes.service';
import { toDocumentSummary } from '../documents/document-summary';
import { PrismaService } from '../prisma/prisma.service';
import { isIsoDate } from '../reading/parse-reading-alertes';
import { matchDemarches } from './match-demarche';

type DemarcheRow = {
  id: string;
  name: string;
  dueOn: Date | null;
  nextAction: string | null;
  state: DemarcheState;
  updatedAt: Date;
  documentCount: number;
};

type StepRow = {
  id: string;
  label: string;
  position: number;
  doneAt: Date | null;
};

/** Compte les Documents liés hors Corbeille. */
const activeDocumentCount = {
  select: {
    documents: {
      where: { document: { deletedAt: null } },
    },
  },
} as const;

/** Première étape ouverte pour dériver `nextAction` en liste. */
const nextOpenStep = {
  where: { doneAt: null },
  orderBy: { position: 'asc' as const },
  take: 1,
  select: { label: true },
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
    return this.toSummary({
      ...demarche,
      nextAction: null,
      documentCount: 0,
    });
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
        steps: nextOpenStep,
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
          nextAction: d.steps[0]?.label ?? null,
          state: d.state,
          updatedAt: d.updatedAt,
          documentCount: d._count.documents,
        }),
      );
  }

  /** Démarches en cours liées à un Document (hors Corbeille). */
  async listForDocument(
    ownerId: string,
    documentId: string,
  ): Promise<DocumentDemarcheLink[]> {
    const links = await this.prisma.demarcheDocument.findMany({
      where: {
        documentId,
        demarche: { ownerId, state: 'en_cours' },
        document: { deletedAt: null, ownerId },
      },
      select: { demarche: { select: { id: true, name: true } } },
      orderBy: { addedAt: 'desc' },
    });
    return links.map((link) => ({
      id: link.demarche.id,
      name: link.demarche.name,
    }));
  }

  /** Suggestions déterministes pour un Document (Notice / titre). */
  async suggestForDocument(
    ownerId: string,
    documentId: string,
    notice: DocumentNotice | null,
    title: string,
  ): Promise<DocumentDemarcheSuggestion[]> {
    const [open, linked] = await Promise.all([
      this.prisma.demarche.findMany({
        where: { ownerId, state: 'en_cours' },
        select: { id: true, name: true },
      }),
      this.listForDocument(ownerId, documentId),
    ]);
    const exclude = new Set(linked.map((d) => d.id));
    return matchDemarches(
      {
        title,
        noticeType: notice?.type ?? null,
        noticeSummary: notice?.summary ?? null,
      },
      open,
      { excludeIds: exclude, limit: 2 },
    ).map((m) => ({ id: m.id, name: m.name, reason: m.reason }));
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
        steps: {
          orderBy: { position: 'asc' },
          select: {
            id: true,
            label: true,
            position: true,
            doneAt: true,
          },
        },
        documents: {
          where: { document: { deletedAt: null } },
          orderBy: { addedAt: 'desc' },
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

    const steps = demarche.steps.map(toStep);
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
        nextAction: nextActionFrom(steps),
        state: demarche.state,
        updatedAt: demarche.updatedAt,
        documentCount: documents.length,
      }),
      documents,
      alertes,
      steps,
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
      nextAction: demarche.nextAction,
      documentCount: demarche.documentCount,
    });
  }

  /** Supprime la Démarche et ses liens / étapes. Aucun Document n'est touché. */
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

  async addStep(
    ownerId: string,
    demarcheId: string,
    dto: CreateDemarcheStepRequest,
  ): Promise<DemarcheDetail> {
    await this.requireOwned(ownerId, demarcheId);
    const label = dto.label.trim();
    if (!label) {
      throw new BadRequestException('label is required');
    }

    const count = await this.prisma.demarcheStep.count({
      where: { demarcheId },
    });
    if (count >= demarcheStepLimit) {
      throw new BadRequestException(
        `Une démarche compte au plus ${demarcheStepLimit} étapes.`,
      );
    }

    const max = await this.prisma.demarcheStep.aggregate({
      where: { demarcheId },
      _max: { position: true },
    });
    const position = (max._max.position ?? -1) + 1;

    await this.prisma.demarcheStep.create({
      data: {
        demarcheId,
        label: label.slice(0, 200),
        position,
      },
    });
    await this.touchDemarche(demarcheId);
    return this.get(ownerId, demarcheId);
  }

  async updateStep(
    ownerId: string,
    demarcheId: string,
    stepId: string,
    dto: UpdateDemarcheStepRequest,
  ): Promise<DemarcheDetail> {
    await this.requireOwned(ownerId, demarcheId);
    const step = await this.requireStep(demarcheId, stepId);

    const data: { label?: string; doneAt?: Date | null } = {};
    if (dto.label !== undefined) {
      const trimmed = dto.label.trim();
      if (!trimmed) {
        throw new BadRequestException('label is required');
      }
      data.label = trimmed.slice(0, 200);
    }
    if (dto.done !== undefined) {
      data.doneAt = dto.done ? (step.doneAt ?? new Date()) : null;
    }
    if (Object.keys(data).length === 0) {
      return this.get(ownerId, demarcheId);
    }

    await this.prisma.demarcheStep.update({
      where: { id: stepId },
      data,
    });
    await this.touchDemarche(demarcheId);
    return this.get(ownerId, demarcheId);
  }

  async removeStep(
    ownerId: string,
    demarcheId: string,
    stepId: string,
  ): Promise<DemarcheDetail> {
    await this.requireOwned(ownerId, demarcheId);
    await this.requireStep(demarcheId, stepId);
    await this.prisma.demarcheStep.delete({ where: { id: stepId } });
    await this.reindexSteps(demarcheId);
    await this.touchDemarche(demarcheId);
    return this.get(ownerId, demarcheId);
  }

  async reorderSteps(
    ownerId: string,
    demarcheId: string,
    dto: ReorderDemarcheStepsRequest,
  ): Promise<DemarcheDetail> {
    await this.requireOwned(ownerId, demarcheId);
    const existing = await this.prisma.demarcheStep.findMany({
      where: { demarcheId },
      select: { id: true },
      orderBy: { position: 'asc' },
    });
    const existingIds = existing.map((s) => s.id);
    const nextIds = dto.stepIds;
    if (
      nextIds.length !== existingIds.length ||
      new Set(nextIds).size !== nextIds.length ||
      existingIds.some((id) => !nextIds.includes(id))
    ) {
      throw new BadRequestException(
        'stepIds must list every step of the Demarche exactly once',
      );
    }

    await this.prisma.$transaction(
      nextIds.map((id, position) =>
        this.prisma.demarcheStep.update({
          where: { id },
          data: { position },
        }),
      ),
    );
    await this.touchDemarche(demarcheId);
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
        steps: nextOpenStep,
      },
    });
    if (!demarche) {
      throw new NotFoundException('Demarche not found');
    }
    return {
      id: demarche.id,
      name: demarche.name,
      dueOn: demarche.dueOn,
      nextAction: demarche.steps[0]?.label ?? null,
      state: demarche.state,
      updatedAt: demarche.updatedAt,
      documentCount: demarche._count.documents,
    };
  }

  private async requireStep(
    demarcheId: string,
    stepId: string,
  ): Promise<StepRow> {
    const step = await this.prisma.demarcheStep.findFirst({
      where: { id: stepId, demarcheId },
      select: { id: true, label: true, position: true, doneAt: true },
    });
    if (!step) {
      throw new NotFoundException('Step not found');
    }
    return step;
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

  private async reindexSteps(demarcheId: string): Promise<void> {
    const steps = await this.prisma.demarcheStep.findMany({
      where: { demarcheId },
      orderBy: { position: 'asc' },
      select: { id: true },
    });
    await this.prisma.$transaction(
      steps.map((step, position) =>
        this.prisma.demarcheStep.update({
          where: { id: step.id },
          data: { position },
        }),
      ),
    );
  }

  private async touchDemarche(demarcheId: string): Promise<void> {
    await this.prisma.demarche.update({
      where: { id: demarcheId },
      data: { updatedAt: new Date() },
    });
  }

  private toSummary(demarche: DemarcheRow): DemarcheSummary {
    return {
      id: demarche.id,
      name: demarche.name,
      dueOn: demarche.dueOn ? isoDate(demarche.dueOn) : null,
      nextAction: demarche.nextAction,
      state: demarche.state,
      updatedAt: demarche.updatedAt.toISOString(),
      documentCount: demarche.documentCount,
    };
  }
}

function toStep(row: StepRow): DemarcheStep {
  return {
    id: row.id,
    label: row.label,
    position: row.position,
    doneAt: row.doneAt ? row.doneAt.toISOString() : null,
  };
}

function nextActionFrom(steps: DemarcheStep[]): string | null {
  return steps.find((s) => s.doneAt == null)?.label ?? null;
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
