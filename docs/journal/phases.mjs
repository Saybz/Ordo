/**
 * Chapitrage du journal (Git + miroir Notion).
 * Une tranche NNN appartient à la première phase dont `to` ≥ NNN.
 */

/** @typedef {{ id: string; title: string; from: number; to: number; blurb: string }} Phase */

/** @type {ReadonlyArray<Phase>} */
export const JOURNAL_PHASES = [
  {
    id: 'phase-0-socle',
    title: 'Phase 0 — Socle',
    from: 0,
    to: 0,
    blurb: 'Monorepo, Docker, règles Cursor, cadrage produit.',
  },
  {
    id: 'phase-1-fondations-api',
    title: 'Phase 1 — Fondations API',
    from: 1,
    to: 8,
    blurb:
      'CI, Prisma, auth Redis, Folders, MinIO, purge Corbeille, Alertes (#1–#7).',
  },
  {
    id: 'phase-2-ui-mvp',
    title: 'Phase 2 — UI web MVP',
    from: 9,
    to: 9,
    blurb: 'Shell, login, bibliothèque lecture, accueil, upload (#17).',
  },
  {
    id: 'phase-3-bibliotheque',
    title: 'Phase 3 — Bibliothèque complète',
    from: 10,
    to: 14,
    blurb:
      'Favori, Folders CRUD, emplacement unique, responsive, Corbeille UI (#20).',
  },
  {
    id: 'phase-4-lecture',
    title: 'Phase 4 — Lecture et assistant',
    from: 15,
    to: 35,
    blurb:
      'Extraction de texte, OCR, recherche, Demander à Ordo, Alertes et Notice, Comparaison, Démarche (#35–#68).',
  },
  {
    id: 'phase-5-rangement',
    title: 'Phase 5 — Rangement proposé à l’import',
    from: 36,
    to: 38,
    blurb:
      'Ordo propose un Folder après la lecture ; l’utilisateur accepte, choisit ailleurs ou écarte (#72).',
  },
  {
    id: 'phase-6-boite',
    title: 'Phase 6 — Boîte Gmail',
    from: 39,
    to: 40,
    blurb:
      'Connexion Gmail en lecture seule, jeton chiffré, puis relevé des pièces jointes.',
  },
  {
    id: 'phase-7-scan-pwa',
    title: 'Phase 7 — Scan mobile (PWA)',
    from: 41,
    to: 41,
    blurb:
      'PWA installable, session photo multipage avec recadrage, PDF → Document (#85).',
  },
  {
    id: 'phase-8-shell-mobile',
    title: 'Phase 8 — Shell mobile (chrome et actions)',
    from: 42,
    to: 102,
    blurb:
      'Alléger la top bar, Demander au centre des onglets, compte et Boîte dans le tiroir, motion UI, densification bibliothèque.',
  },
  {
    id: 'phase-9-outils-partage',
    title: 'Phase 9 — Outils, partage et actions groupées',
    from: 103,
    to: 199,
    blurb:
      'Outils PDF (signer, compresser), sélection multiple, brouillon Gmail, partage système PWA (Web Share).',
  },
];

/** @param {string} filename ex. `012-document-folder-link.md` */
export function trancheNumber(filename) {
  const m = basenameSafe(filename).match(/^(\d{3})-/);
  if (!m) return null;
  return Number(m[1]);
}

/** @param {number} n */
export function phaseForTranche(n) {
  return JOURNAL_PHASES.find((p) => n >= p.from && n <= p.to) ?? null;
}

function basenameSafe(path) {
  const parts = path.replace(/\\/g, '/').split('/');
  return parts[parts.length - 1] ?? path;
}
