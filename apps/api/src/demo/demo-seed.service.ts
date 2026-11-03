import { Injectable, Logger } from '@nestjs/common';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { SessionsService } from '../sessions/sessions.service';
import { previewStorageKey } from '../reading/document-preview-image';
import { StorageService } from '../storage/storage.service';
import { DEMO_DOCS } from './demo-docs';
import { buildDemoPdf } from './minimal-pdf';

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
      const { pdf, pageTexts } = buildDemoPdf(spec.pdf);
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
            create: pageTexts.map((text, i) => ({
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
                  page: Math.min(f.page, pageTexts.length),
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
                    page: Math.min(spec.alerte.page, pageTexts.length),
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

    // Indices catalogue : bail(0), quittance(1), mutuelle attestation(3),
    // cr(4), prop Harmonie 2027(15), prop Alan 2027(16)
    const bailId = createdIds[0];
    const quittanceId = createdIds[1];
    const mutuelleId = createdIds[3];
    const crId = createdIds[4];
    const propHarmonieId = createdIds[15];
    const propAlanId = createdIds[16];
    if (
      !bailId ||
      !quittanceId ||
      !mutuelleId ||
      !crId ||
      !propHarmonieId ||
      !propAlanId
    ) {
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
          create: [{ documentId: propHarmonieId }, { documentId: propAlanId }],
        },
      },
    });
    await this.prisma.demarche.create({
      data: {
        ownerId: demo.id,
        name: 'Suivi santé annuel',
        dueOn: new Date('2026-12-01'),
        state: 'en_cours',
        documents: {
          create: [{ documentId: crId }, { documentId: mutuelleId }],
        },
      },
    });

    this.logger.log(
      `Démo reseedée : ${createdIds.length} documents pour ${email}`,
    );
    return { documentCount: createdIds.length };
  }
}

function createId(): string {
  return `c${randomBytes(12).toString('hex')}`;
}
