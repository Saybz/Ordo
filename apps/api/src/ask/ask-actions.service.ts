import {
  BadRequestException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  AskActionCandidate,
  AskConfirmRequest,
  AskConfirmResponse,
  AskContext,
  AskProposeResponse,
  AuthUser,
} from '@ordo/shared-types';
import { assertDemoAllowsWrite } from '../auth/demo-not-allowed';
import { DemarchesService } from '../demarches/demarches.service';
import { DocumentSearchService } from '../documents/document-search.service';
import { PrismaService } from '../prisma/prisma.service';
import { AskActionStore } from './ask-action-store';
import { AskService, ASK_NOTHING_FOUND } from './ask.service';
import {
  parseAskIntent,
  refersToCurrentDocument,
  suggestAskIntents,
} from './parse-ask-intent';

const MAX_CANDIDATES = 8;

@Injectable()
export class AskActionsService {
  constructor(
    private readonly ask: AskService,
    private readonly store: AskActionStore,
    private readonly search: DocumentSearchService,
    private readonly demarches: DemarchesService,
    private readonly prisma: PrismaService,
  ) {}

  async propose(
    ownerId: string,
    question: string,
    context?: AskContext,
  ): Promise<AskProposeResponse> {
    const intent = parseAskIntent(question);
    if (intent.type === 'answer') {
      if (refersToCurrentDocument(question) && !context?.documentId) {
        return {
          kind: 'clarify',
          message:
            'Ouvrez un document, puis redemandez — « ce document » désigne celui que vous consultez.',
        };
      }
      // Sur une fiche : toujours lire ce Document (pas toute la bibliothèque).
      const answer = await this.ask.ask(ownerId, question, {
        documentId: context?.documentId,
      });
      const empty =
        answer.sources.length === 0 ||
        answer.answer === ASK_NOTHING_FOUND ||
        (answer.answer != null &&
          /ne (peux|puis) pas r[ée]pondre/i.test(answer.answer));
      const suggestions = empty ? suggestAskIntents(question) : [];
      if (empty && suggestions.length > 0) {
        return {
          kind: 'clarify',
          message:
            'Je n’ai pas trouvé ça dans vos documents. Vouliez-vous plutôt faire une de ces actions ?',
          suggestions: suggestions.map((s) => ({
            action: s.action,
            label: s.label,
            question: s.question,
          })),
        };
      }
      return { kind: 'answer', ...answer };
    }
    if (intent.type === 'comparer') {
      return this.proposeComparer(ownerId, intent, context);
    }
    if (intent.type === 'ajouter_a_demarche') {
      return this.proposeAddToDemarche(ownerId, intent, context);
    }
    return this.proposeDemarche(ownerId, intent, context);
  }

  async confirm(
    user: AuthUser,
    body: AskConfirmRequest,
  ): Promise<AskConfirmResponse> {
    const ownerId = user.id;
    const stored = await this.store.take(body.proposalId.trim());
    if (!stored || stored.userId !== ownerId) {
      throw new GoneException(
        'Cette proposition a expiré. Relancez votre demande.',
      );
    }

    if (stored.action === 'comparer') {
      const anchorId = stored.anchorId;
      const targetId = stored.targetId ?? body.chosenDocumentId?.trim();
      if (!anchorId || !targetId) {
        throw new BadRequestException('chosenDocumentId is required');
      }
      if (anchorId === targetId) {
        throw new BadRequestException('Cannot compare a Document with itself');
      }
      await this.requireComparable(ownerId, anchorId);
      await this.requireComparable(ownerId, targetId);
      return {
        kind: 'done',
        action: 'comparer',
        href: `/documents/${anchorId}/comparer?avec=${encodeURIComponent(targetId)}`,
        message: 'Comparaison ouverte.',
      };
    }

    assertDemoAllowsWrite(user);

    if (stored.action === 'ajouter_a_demarche') {
      const demarcheId = (
        stored.demarcheId ||
        body.chosenDemarcheId?.trim() ||
        ''
      ).trim();
      if (!demarcheId) {
        throw new BadRequestException('chosenDemarcheId is required');
      }
      const documentId = (
        stored.documentIds?.[0] ||
        body.chosenDocumentId?.trim() ||
        ''
      ).trim();
      if (!documentId) {
        throw new BadRequestException('documentId is required');
      }
      const detail = await this.demarches.addDocument(ownerId, demarcheId, {
        documentId,
      });
      return {
        kind: 'done',
        action: 'ajouter_a_demarche',
        href: `/demarches/${detail.id}`,
        message: `Document ajouté à « ${detail.name} ».`,
      };
    }

    const name = (
      body.demarcheName?.trim() ||
      stored.demarcheName ||
      ''
    ).trim();
    if (!name) {
      throw new BadRequestException('demarcheName is required');
    }
    const created = await this.demarches.create(ownerId, { name });
    const documentIds = [
      ...(stored.documentIds ?? []),
      ...(body.chosenDocumentId ? [body.chosenDocumentId.trim()] : []),
    ];
    const unique = [...new Set(documentIds)];
    for (const documentId of unique) {
      try {
        await this.demarches.addDocument(ownerId, created.id, { documentId });
      } catch {
        // Document disparu entre propose et confirm : on ignore ce lien.
      }
    }
    return {
      kind: 'done',
      action: 'creer_demarche',
      href: `/demarches/${created.id}`,
      message: `Démarche « ${created.name} » créée.`,
    };
  }

  private async proposeComparer(
    ownerId: string,
    intent: Extract<ReturnType<typeof parseAskIntent>, { type: 'comparer' }>,
    context?: AskContext,
  ): Promise<AskProposeResponse> {
    const anchorId = intent.usesCurrentDocument
      ? context?.documentId
      : undefined;

    if (intent.usesCurrentDocument && !anchorId) {
      return {
        kind: 'clarify',
        action: 'comparer',
        message:
          'Ouvrez la fiche du document à comparer, ou nommez-le dans la question (ex. « compare le devis Dupont avec le devis Martin »).',
      };
    }

    if (!anchorId && !intent.searchQuery) {
      return {
        kind: 'clarify',
        action: 'comparer',
        message:
          'Précisez les deux documents à comparer, ou ouvrez-en un et dites « compare ce document avec… ».',
      };
    }

    let anchor: AskActionCandidate | undefined;
    if (anchorId) {
      const found = await this.toCandidate(ownerId, anchorId);
      if (!found) {
        return {
          kind: 'clarify',
          action: 'comparer',
          message: 'Le document de cette page est introuvable.',
        };
      }
      anchor = found;
      const ok = await this.isComparable(ownerId, anchorId);
      if (!ok) {
        return {
          kind: 'clarify',
          action: 'comparer',
          message: `« ${anchor.title} » n’est pas encore prêt à être comparé (il faut une description). Ouvrez la fiche et lancez Décrire.`,
        };
      }
    }

    const exclude = new Set<string>(anchorId ? [anchorId] : []);
    const candidates = intent.searchQuery
      ? await this.findComparableCandidates(
          ownerId,
          intent.searchQuery,
          exclude,
        )
      : [];

    if (!anchor) {
      // Sans ancre : les candidats sont les deux côtés — on demande de choisir le premier via clarify pour MVP
      // Simpler: if search returns candidates and no anchor, ask user to open a fiche OR pick two - too hard.
      // Require anchor OR at least 2 search hits where we set first as... no.
      // UX: without current doc, search for query and if exactly 2, propose them; if more, clarify.
      if (candidates.length === 0) {
        return {
          kind: 'clarify',
          action: 'comparer',
          message: intent.searchQuery
            ? `Aucun document comparable trouvé pour « ${intent.searchQuery} ».`
            : 'Précisez les documents à comparer.',
        };
      }
      if (candidates.length === 1) {
        return {
          kind: 'clarify',
          action: 'comparer',
          message: `Un seul document trouvé (« ${candidates[0].title} »). Ouvrez l’autre document et relancez, ou précisez deux titres.`,
        };
      }
      if (candidates.length === 2) {
        const [a, b] = candidates;
        const proposalId = await this.store.save({
          userId: ownerId,
          action: 'comparer',
          anchorId: a.documentId,
          targetId: b.documentId,
        });
        return {
          kind: 'action',
          proposalId,
          action: 'comparer',
          status: 'ready',
          summary: `Comparer « ${a.title} » avec « ${b.title} » ?`,
          anchor: a,
          target: b,
        };
      }
      return {
        kind: 'clarify',
        action: 'comparer',
        message: `Plusieurs documents correspondent à « ${intent.searchQuery} ». Ouvrez celui de départ, puis redemandez la comparaison.`,
      };
    }

    if (candidates.length === 0) {
      return {
        kind: 'clarify',
        action: 'comparer',
        message: intent.searchQuery
          ? `Aucun autre document comparable pour « ${intent.searchQuery} ».`
          : 'Indiquez avec quoi comparer (ex. « avec un autre devis cuisine »).',
      };
    }

    if (candidates.length === 1) {
      const target = candidates[0];
      const proposalId = await this.store.save({
        userId: ownerId,
        action: 'comparer',
        anchorId: anchor.documentId,
        targetId: target.documentId,
      });
      return {
        kind: 'action',
        proposalId,
        action: 'comparer',
        status: 'ready',
        summary: `Comparer « ${anchor.title} » avec « ${target.title} » ?`,
        anchor,
        target,
      };
    }

    const proposalId = await this.store.save({
      userId: ownerId,
      action: 'comparer',
      anchorId: anchor.documentId,
    });
    return {
      kind: 'action',
      proposalId,
      action: 'comparer',
      status: 'needs_pick',
      summary: `Comparer « ${anchor.title} » avec lequel de ces documents ?`,
      anchor,
      candidates: candidates.slice(0, MAX_CANDIDATES),
    };
  }

  private async proposeAddToDemarche(
    ownerId: string,
    intent: Extract<
      ReturnType<typeof parseAskIntent>,
      { type: 'ajouter_a_demarche' }
    >,
    context?: AskContext,
  ): Promise<AskProposeResponse> {
    if (intent.usesCurrentDocument && !context?.documentId) {
      return {
        kind: 'clarify',
        action: 'ajouter_a_demarche',
        message:
          'Ouvrez la fiche du document à lier, puis redemandez (ex. « ajoute ce document à la démarche Location »).',
      };
    }
    if (!intent.usesCurrentDocument && !context?.documentId) {
      return {
        kind: 'clarify',
        action: 'ajouter_a_demarche',
        message:
          'Ouvrez le document à ajouter, ou dites « ajoute ce document à la démarche… » depuis sa fiche.',
      };
    }
    const documentId = context!.documentId!;
    const candidate = await this.toCandidate(ownerId, documentId);
    if (!candidate) {
      return {
        kind: 'clarify',
        action: 'ajouter_a_demarche',
        message: 'Le document de cette page est introuvable.',
      };
    }

    const open = (await this.demarches.list(ownerId)).filter(
      (d) => d.state === 'en_cours',
    );
    if (open.length === 0) {
      return {
        kind: 'clarify',
        action: 'ajouter_a_demarche',
        message:
          'Aucune démarche en cours. Créez-en une d’abord (ex. « crée une démarche Location »).',
      };
    }

    const query = intent.demarcheQuery.trim().toLowerCase();
    let matched = open;
    if (query.length >= 2) {
      matched = open.filter((d) => d.name.toLowerCase().includes(query));
      if (matched.length === 0) {
        matched = open;
      }
    }

    if (matched.length === 1) {
      const demarche = matched[0]!;
      const proposalId = await this.store.save({
        userId: ownerId,
        action: 'ajouter_a_demarche',
        demarcheId: demarche.id,
        documentIds: [documentId],
      });
      return {
        kind: 'action',
        proposalId,
        action: 'ajouter_a_demarche',
        status: 'ready',
        summary: `Ajouter « ${candidate.title} » à « ${demarche.name} » ?`,
        demarcheId: demarche.id,
        documents: [candidate],
      };
    }

    const proposalId = await this.store.save({
      userId: ownerId,
      action: 'ajouter_a_demarche',
      documentIds: [documentId],
    });
    return {
      kind: 'action',
      proposalId,
      action: 'ajouter_a_demarche',
      status: 'needs_pick',
      summary: `Ajouter « ${candidate.title} » à laquelle de ces démarches ?`,
      documents: [candidate],
      demarcheCandidates: matched.slice(0, MAX_CANDIDATES).map((d) => ({
        demarcheId: d.id,
        name: d.name,
      })),
    };
  }

  private async proposeDemarche(
    ownerId: string,
    intent: Extract<
      ReturnType<typeof parseAskIntent>,
      { type: 'creer_demarche' }
    >,
    context?: AskContext,
  ): Promise<AskProposeResponse> {
    const documents: AskActionCandidate[] = [];
    if (intent.usesCurrentDocument) {
      if (!context?.documentId) {
        return {
          kind: 'clarify',
          action: 'creer_demarche',
          message:
            'Ouvrez la fiche du document à lier, ou créez la démarche sans document (ex. « crée une démarche Impôts 2026 »).',
        };
      }
      const candidate = await this.toCandidate(ownerId, context.documentId);
      if (!candidate) {
        return {
          kind: 'clarify',
          action: 'creer_demarche',
          message: 'Le document de cette page est introuvable.',
        };
      }
      documents.push(candidate);
    }

    const name = intent.name;
    const proposalId = await this.store.save({
      userId: ownerId,
      action: 'creer_demarche',
      demarcheName: name,
      documentIds: documents.map((d) => d.documentId),
    });

    const linked =
      documents.length > 0 ? ` Document lié : « ${documents[0].title} ».` : '';
    return {
      kind: 'action',
      proposalId,
      action: 'creer_demarche',
      status: 'ready',
      summary: `Créer la démarche « ${name} » ?${linked}`,
      demarcheName: name,
      documents,
    };
  }

  private async findComparableCandidates(
    ownerId: string,
    query: string,
    exclude: Set<string>,
  ): Promise<AskActionCandidate[]> {
    if (query.trim().length < 2) return [];
    let results;
    try {
      results = await this.search.search(ownerId, query);
    } catch {
      return [];
    }
    const out: AskActionCandidate[] = [];
    for (const hit of results) {
      if (exclude.has(hit.id)) continue;
      if (!(await this.isComparable(ownerId, hit.id))) continue;
      out.push({
        documentId: hit.id,
        title: hit.title,
        location: null,
      });
      if (out.length >= MAX_CANDIDATES) break;
    }
    return out;
  }

  private async toCandidate(
    ownerId: string,
    documentId: string,
  ): Promise<AskActionCandidate | null> {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, ownerId, deletedAt: null },
      select: { id: true, title: true, folderId: true },
    });
    if (!document) return null;
    return {
      documentId: document.id,
      title: document.title,
      location: null,
    };
  }

  private async isComparable(
    ownerId: string,
    documentId: string,
  ): Promise<boolean> {
    const document = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        ownerId,
        deletedAt: null,
        readingStatus: 'pret',
        notice: { isNot: null },
      },
      select: { id: true },
    });
    return document != null;
  }

  private async requireComparable(
    ownerId: string,
    documentId: string,
  ): Promise<void> {
    if (!(await this.isComparable(ownerId, documentId))) {
      throw new NotFoundException('Document not comparable');
    }
  }
}
