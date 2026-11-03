import { Injectable, Logger } from '@nestjs/common';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { SessionsService } from '../sessions/sessions.service';
import { previewStorageKey } from '../reading/document-preview-image';
import { StorageService } from '../storage/storage.service';
import { buildMinimalPdf } from './minimal-pdf';

type SeedDoc = {
  title: string;
  filename: string;
  folder: 'logement' | 'sante' | 'admin' | null;
  pages: string[];
  notice: {
    type: string;
    summary: string;
    facts: { label: string; value: string; page: number }[];
  };
  favori?: boolean;
  opened?: boolean;
  alerte?: {
    message: string;
    priority: 'a_noter' | 'urgente';
    page: number;
    dueOn?: string;
  };
  /** Document à la racine avec proposition de rangement. */
  rangementPath?: string[];
};

const DEMO_DOCS: SeedDoc[] = [
  {
    title: 'Bail location — rue des Lilas',
    filename: 'bail-lilas.pdf',
    folder: 'logement',
    pages: [
      'BAIL DE LOCATION — 12 rue des Lilas, 69003 Lyon. Locataire : Camille Martin. Loyer : 820 € charges comprises. Dépôt de garantie : 820 €. Entrée dans les lieux : 1er septembre 2024. Durée : 3 ans tacite reconduction.',
      'Clause 8 — Préavis : le locataire dispose d’un préavis de trois mois. Clause 12 — Révision annuelle selon l’IRL du trimestre de référence.',
    ],
    notice: {
      type: 'Bail',
      summary:
        'Bail de location à Lyon pour Camille Martin. Loyer 820 € CC, dépôt égal à un mois.',
      facts: [
        { label: 'Loyer', value: '820 € CC', page: 1 },
        { label: 'Adresse', value: '12 rue des Lilas, Lyon', page: 1 },
        { label: 'Préavis', value: '3 mois', page: 2 },
      ],
    },
    favori: true,
    opened: true,
    alerte: {
      message: 'Révision de loyer possible à la date anniversaire du bail.',
      priority: 'a_noter',
      page: 2,
    },
  },
  {
    title: 'Quittance loyer — octobre 2026',
    filename: 'quittance-octobre.pdf',
    folder: 'logement',
    pages: [
      'QUITTANCE DE LOYER — Période : octobre 2026. Montant reçu : 820,00 €. Propriétaire : SCI Lilas. Locataire : Camille Martin. Payé le 3 octobre 2026.',
    ],
    notice: {
      type: 'Quittance',
      summary: 'Quittance d’octobre 2026 pour 820 €, payée le 3 octobre.',
      facts: [
        { label: 'Période', value: 'octobre 2026', page: 1 },
        { label: 'Montant', value: '820 €', page: 1 },
      ],
    },
    opened: true,
  },
  {
    title: 'Attestation mutuelle Harmonie',
    filename: 'mutuelle-harmonie.pdf',
    folder: 'sante',
    pages: [
      'ATTESTATION DE DROITS — Harmonie Mutuelle. Assuré : Camille Martin. N° adhérent : HM-449201. Couverture : responsable + option 2. Validité jusqu’au 31/12/2026. Télétransmission carte Vitale active.',
    ],
    notice: {
      type: 'Mutuelle',
      summary:
        'Attestation Harmonie Mutuelle valide jusqu’au 31 décembre 2026, option 2.',
      facts: [
        { label: 'Échéance', value: '31/12/2026', page: 1 },
        { label: 'Adhérent', value: 'HM-449201', page: 1 },
      ],
    },
    opened: true,
    alerte: {
      message: 'Renouvellement de la mutuelle à prévoir avant le 31/12/2026.',
      priority: 'urgente',
      page: 1,
      dueOn: '2026-12-15',
    },
  },
  {
    title: 'Avis d’impôt 2026',
    filename: 'avis-impot-2026.pdf',
    folder: 'admin',
    pages: [
      'AVIS D’IMPÔT SUR LE REVENU — Année 2026. Déclarant : Camille Martin. Revenu fiscal de référence : 28 400 €. Impôt net : 1 246 €. Prélèvement à la source déjà pris en compte. Reste à payer : 0 €.',
    ],
    notice: {
      type: 'Impôt',
      summary:
        'Avis d’impôt 2026 : RFR 28 400 €, impôt net 1 246 € déjà prélevé.',
      facts: [
        { label: 'RFR', value: '28 400 €', page: 1 },
        { label: 'Impôt net', value: '1 246 €', page: 1 },
      ],
    },
    opened: true,
  },
  {
    title: 'Facture EDF — septembre 2026',
    filename: 'facture-edf-sept.pdf',
    folder: null,
    pages: [
      'FACTURE ÉLECTRICITÉ — EDF. Client : Camille Martin. Période : 01/09/2026–30/09/2026. Montant TTC : 67,42 €. À régler avant le 20/10/2026. IBAN prélèvement enregistré.',
    ],
    notice: {
      type: 'Facture',
      summary:
        'Facture EDF de septembre 2026 pour 67,42 €, échéance le 20 octobre.',
      facts: [
        { label: 'Montant', value: '67,42 €', page: 1 },
        { label: 'Échéance', value: '20/10/2026', page: 1 },
      ],
    },
    opened: false,
    rangementPath: ['Logement'],
    alerte: {
      message: 'Paiement EDF à vérifier avant le 20/10/2026.',
      priority: 'urgente',
      page: 1,
      dueOn: '2026-10-20',
    },
  },
  {
    title: 'RIB Crédit Mutuel',
    filename: 'rib-cm.pdf',
    folder: 'admin',
    pages: [
      'RELEVÉ D’IDENTITÉ BANCAIRE — Crédit Mutuel. Titulaire : Camille Martin. IBAN : FR76 1027 8060 1300 0205 7010 125. BIC : CMCIFR2A.',
    ],
    notice: {
      type: 'RIB',
      summary: 'RIB Crédit Mutuel au nom de Camille Martin.',
      facts: [{ label: 'Banque', value: 'Crédit Mutuel', page: 1 }],
    },
    favori: true,
    opened: true,
  },
  {
    title: 'Compte-rendu médical — Dr. Lefèvre',
    filename: 'cr-medical.pdf',
    folder: 'sante',
    pages: [
      'COMPTE-RENDU DE CONSULTATION — Dr. Lefèvre, médecine générale. Patient : Camille Martin. Date : 12 septembre 2026. Motif : suivi annuel. Ordonnance jointe pour bilans sanguins. Prochain rendez-vous suggéré dans 12 mois.',
    ],
    notice: {
      type: 'Santé',
      summary:
        'Consultation du 12 septembre 2026 chez le Dr. Lefèvre, bilans prescrits.',
      facts: [
        { label: 'Date', value: '12/09/2026', page: 1 },
        { label: 'Médecin', value: 'Dr. Lefèvre', page: 1 },
      ],
    },
    opened: false,
  },
];

@Injectable()
export class DemoSeedService {
  private readonly logger = new Logger(DemoSeedService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly sessions: SessionsService,
  ) {}

  /** Crée ou met à jour le compte perso (env) et le compte démo + contenu. */
  async ensureAccountsAndDemoContent(): Promise<void> {
    await this.ensurePersoUser();
    await this.resetDemoContent();
  }

  async ensurePersoUser(): Promise<void> {
    const email = process.env.ORDO_PERSO_EMAIL?.trim().toLowerCase();
    const password = process.env.ORDO_PERSO_PASSWORD?.trim();
    const displayName =
      process.env.ORDO_PERSO_DISPLAY_NAME?.trim() || 'Compte perso';
    if (!email || !password) {
      this.logger.warn(
        'ORDO_PERSO_EMAIL / ORDO_PERSO_PASSWORD absents — compte perso non créé',
      );
      return;
    }
    const passwordHash = await argon2.hash(password);
    await this.prisma.user.upsert({
      where: { email },
      create: {
        email,
        passwordHash,
        displayName,
        role: 'perso',
      },
      update: {
        passwordHash,
        displayName,
        role: 'perso',
      },
    });
    this.logger.log(`Compte perso prêt (${email})`);
  }

  /**
   * Wipe + reseed du seul user `role=demo`.
   * Ne touche jamais un user `perso`.
   */
  async resetDemoContent(): Promise<{ documentCount: number }> {
    const email =
      process.env.ORDO_DEMO_EMAIL?.trim().toLowerCase() || 'demo@ordo.local';
    const displayName =
      process.env.ORDO_DEMO_DISPLAY_NAME?.trim() || 'Camille (démo)';

    const existing = await this.prisma.user.findFirst({
      where: { role: 'demo' },
    });
    if (existing) {
      await this.sessions.destroyAllForUser(existing.id);
      const docs = await this.prisma.document.findMany({
        where: { ownerId: existing.id },
        select: { storageKey: true },
      });
      for (const doc of docs) {
        try {
          await this.storage.deleteObject(doc.storageKey);
        } catch {
          /* objet déjà absent */
        }
        try {
          await this.storage.deleteObject(previewStorageKey(doc.storageKey));
        } catch {
          /* ignore */
        }
      }
      // Folders : enfants d’abord (Restrict sur parentId).
      await this.prisma.demarche.deleteMany({
        where: { ownerId: existing.id },
      });
      await this.prisma.document.deleteMany({
        where: { ownerId: existing.id },
      });
      const folders = await this.prisma.folder.findMany({
        where: { ownerId: existing.id },
        select: { id: true, parentId: true },
      });
      const remaining = new Map(folders.map((f) => [f.id, f.parentId]));
      while (remaining.size > 0) {
        const leaves = [...remaining.entries()].filter(
          ([id]) => ![...remaining.values()].includes(id),
        );
        const batch = leaves.length > 0 ? leaves : [...remaining.entries()];
        for (const [id] of batch) {
          await this.prisma.folder.delete({ where: { id } });
          remaining.delete(id);
        }
      }
      await this.prisma.user.delete({ where: { id: existing.id } });
    }

    // Si un user existe déjà avec cet email mais role perso (mauvais seed), on refuse.
    const conflict = await this.prisma.user.findUnique({ where: { email } });
    if (conflict && conflict.role !== 'demo') {
      throw new Error(
        `ORDO_DEMO_EMAIL (${email}) est déjà un compte perso — choisissez un autre email`,
      );
    }

    const passwordHash = await argon2.hash(randomBytes(32).toString('hex'));
    const demo = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        displayName,
        role: 'demo',
      },
    });

    const logement = await this.prisma.folder.create({
      data: { ownerId: demo.id, name: 'Logement' },
    });
    const sante = await this.prisma.folder.create({
      data: { ownerId: demo.id, name: 'Santé' },
    });
    const admin = await this.prisma.folder.create({
      data: { ownerId: demo.id, name: 'Admin' },
    });
    const folderId = {
      logement: logement.id,
      sante: sante.id,
      admin: admin.id,
    } as const;

    const createdIds: string[] = [];
    for (const spec of DEMO_DOCS) {
      const id = createId();
      const storageKey = `users/${demo.id}/documents/${id}`;
      const pdf = buildMinimalPdf([spec.title, ...spec.pages]);
      await this.storage.putObject(storageKey, pdf, 'application/pdf');

      await this.prisma.document.create({
        data: {
          id,
          ownerId: demo.id,
          title: spec.title,
          readingStatus: 'pret',
          favori: spec.favori ?? false,
          storageKey,
          mimeType: 'application/pdf',
          sizeBytes: pdf.length,
          originalFilename: spec.filename,
          folderId: spec.folder ? folderId[spec.folder] : null,
          openedAt: spec.opened === false ? null : new Date(),
          source: 'manuel',
          pages: {
            create: spec.pages.map((text, i) => ({
              page: i + 1,
              text,
            })),
          },
          notice: {
            create: {
              ownerId: demo.id,
              type: spec.notice.type,
              summary: spec.notice.summary,
              facts: {
                create: spec.notice.facts.map((f, position) => ({
                  label: f.label,
                  value: f.value,
                  page: f.page,
                  position,
                })),
              },
            },
          },
          ...(spec.alerte
            ? {
                alertes: {
                  create: {
                    ownerId: demo.id,
                    page: spec.alerte.page,
                    message: spec.alerte.message,
                    priority: spec.alerte.priority,
                    dueOn: spec.alerte.dueOn
                      ? new Date(spec.alerte.dueOn)
                      : null,
                  },
                },
              }
            : {}),
          ...(spec.rangementPath
            ? {
                rangement: {
                  create: {
                    ownerId: demo.id,
                    path: spec.rangementPath,
                  },
                },
              }
            : {}),
        },
      });
      createdIds.push(id);
    }

    const [bailId, quittanceId, mutuelleId, impotId] = createdIds;
    if (!bailId || !quittanceId || !mutuelleId || !impotId) {
      throw new Error('Seed démo incomplet : documents manquants');
    }

    await this.prisma.demarche.create({
      data: {
        ownerId: demo.id,
        name: 'Dossier location à jour',
        dueOn: new Date('2026-11-30'),
        state: 'en_cours',
        documents: {
          create: [{ documentId: bailId }, { documentId: quittanceId }],
        },
      },
    });
    await this.prisma.demarche.create({
      data: {
        ownerId: demo.id,
        name: 'Renouvellement mutuelle',
        dueOn: new Date('2026-12-15'),
        state: 'en_cours',
        documents: {
          create: [{ documentId: mutuelleId }, { documentId: impotId }],
        },
      },
    });

    this.logger.log(
      `Démo reseedée : ${createdIds.length} documents pour ${email}`,
    );
    return { documentCount: createdIds.length };
  }
}

/** CUID-like id sans dépendance externe (Prisma @default(cuid) côté create explicite). */
function createId(): string {
  return `c${randomBytes(12).toString('hex')}`;
}
