export const healthPath = 'health';

export const askPath = 'ask';

/** Proposition d'action puis confirmation (catalogue fermé). */
export const askActionPaths = {
  propose: 'ask/actions/propose',
  confirm: 'ask/actions/confirm',
} as const;

/** Bornes de `question` pour `POST /ask`, après `trim`. */
export const askQuestionLength = { min: 2, max: 500 } as const;

export type AskRequest = {
  question: string;
};

/**
 * Où l'utilisateur se trouve dans l'app. Sert à résoudre « ce document ».
 * Jamais de contenu de fichier : seulement des ids déjà connus du web.
 */
export type AskContext = {
  documentId?: string;
  folderId?: string;
  demarcheId?: string;
};

/** Actions qu'Ordo peut proposer depuis Demander (catalogue fermé). */
export type AskActionKind =
  'comparer' | 'creer_demarche' | 'ajouter_a_demarche';

/** Démarche proposée dans un picker Ask (pas un Document). */
export type AskDemarcheCandidate = {
  demarcheId: string;
  name: string;
};

/** Document affiché dans une proposition / un picker — pas le fichier. */
export type AskActionCandidate = {
  documentId: string;
  title: string;
  /** Chemin du Folder, `null` à la racine. */
  location: string | null;
};

export type AskProposeRequest = {
  question: string;
  context?: AskContext;
};

/**
 * Encadrent les mots trouvés dans `AskSource.excerpt`. Caractères à usage privé :
 * ils n'apparaissent pas dans un texte lu, et le web les découpe sans HTML.
 */
export const askHighlightMarks = { start: '\uE000', end: '\uE001' } as const;

/** Passage envoyé au modèle et affiché tel quel. Jamais le texte complet ni la clé de stockage. */
export type AskSource = {
  documentId: string;
  title: string;
  /** Chemin du Folder (« Logement / Bail »), `null` à la racine. */
  location: string | null;
  page: number;
  /** Court extrait, mots trouvés entre `askHighlightMarks`. */
  excerpt: string;
};

export type AskResponse = {
  /** `null` quand le modèle n'a pas pu répondre : les passages restent affichés. */
  answer: string | null;
  sources: AskSource[];
};

/** Réponse citée (même forme que `POST /ask`). */
export type AskProposeAnswer = {
  kind: 'answer';
} & AskResponse;

/**
 * Action prête à confirmer, ou en attente d'un choix parmi des candidats.
 * `proposalId` est one-shot (Redis) : la confirmation l'consume.
 */
export type AskProposeAction = {
  kind: 'action';
  proposalId: string;
  action: AskActionKind;
  /** Phrase courte pour la carte (« Comparer A avec B »). */
  summary: string;
  /** `ready` = Confirmer ; `needs_pick` = choisir d'abord dans `candidates`. */
  status: 'ready' | 'needs_pick';
  anchor?: AskActionCandidate;
  target?: AskActionCandidate;
  candidates?: AskActionCandidate[];
  /** Nom proposé pour `creer_demarche` (éditable avant confirm). */
  demarcheName?: string;
  /** Documents déjà retenus pour la démarche (ex. document de la fiche). */
  documents?: AskActionCandidate[];
  /** Démarche cible déjà choisie (`ajouter_a_demarche` ready). */
  demarcheId?: string;
  /** Choix parmi des Démarches en cours (`ajouter_a_demarche` needs_pick). */
  demarcheCandidates?: AskDemarcheCandidate[];
};

/** Piste d’action proche du sens de la question (pas encore confirmée). */
export type AskProposeSuggestion = {
  action: AskActionKind;
  /** Libellé du bouton. */
  label: string;
  /** Reformulation à renvoyer à `propose`. */
  question: string;
};

/** Pas assez d'info pour agir : message clair, pas d'effet de bord. */
export type AskProposeClarify = {
  kind: 'clarify';
  message: string;
  action?: AskActionKind;
  /** Alternatives proches si la question n’a pas matché net. */
  suggestions?: AskProposeSuggestion[];
};

export type AskProposeResponse =
  AskProposeAnswer | AskProposeAction | AskProposeClarify;

export type AskConfirmRequest = {
  proposalId: string;
  /** Obligatoire si la proposition était `needs_pick` (Documents). */
  chosenDocumentId?: string;
  /** Remplace le nom proposé pour `creer_demarche`. */
  demarcheName?: string;
  /** Obligatoire si `ajouter_a_demarche` était `needs_pick`. */
  chosenDemarcheId?: string;
};

/** Après confirm : le web navigue vers `href` (comparaison ou fiche démarche). */
export type AskConfirmResponse = {
  kind: 'done';
  action: AskActionKind;
  href: string;
  message: string;
};

export type HealthResponse = {
  status: 'ok';
};

export function buildHealthResponse(): HealthResponse {
  return { status: 'ok' };
}

export const authPaths = {
  register: 'auth/register',
  login: 'auth/login',
  /** Entrée démo 1 clic (compte seedé). */
  demo: 'auth/demo',
  logout: 'auth/logout',
  me: 'auth/me',
} as const;

/** Compte figé : démo publique vs espace perso. */
export type UserRole = 'perso' | 'demo';

/** User exposé au client — jamais le hash du mot de passe. */
export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
};

export type RegisterRequest = {
  email: string;
  password: string;
  displayName: string;
  /** Code d’invitation quand AUTH_OPEN_REGISTER n’est pas true. */
  invite?: string;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export function toAuthUser(user: AuthUser): AuthUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
  };
}

/** Reset quotidien du compte démo (cron ops, header secret purge). */
export const demoInternalPaths = {
  reset: 'internal/demo/reset',
} as const;

export const folderPaths = {
  root: 'folders',
  byId: (id: string) => `folders/${id}`,
} as const;

/** Folder exposé en liste (pas le sous-arbre Documents). */
export type FolderSummary = {
  id: string;
  name: string;
  parentId: string | null;
  updatedAt: string;
};

/** Détail Folder : enfants Folder directs + Documents liés en direct. */
export type FolderDetail = FolderSummary & {
  children: FolderSummary[];
  /** Documents rangés directement dans ce Folder (pas le sous-arbre). */
  documents: DocumentSummary[];
};

export type CreateFolderRequest = {
  name: string;
  parentId?: string | null;
};

export type UpdateFolderRequest = {
  name?: string;
  parentId?: string | null;
};

export const documentPaths = {
  root: 'documents',
  byId: (id: string) => `documents/${id}`,
  download: (id: string) => `documents/${id}/download`,
  /** Octets du fichier via session (pas d’URL MinIO côté navigateur). */
  fichier: (id: string) => `documents/${id}/fichier`,
  /** Miniature JPEG page 1 / image — session, pas MinIO. */
  apercu: (id: string) => `documents/${id}/apercu`,
  copy: (id: string) => `documents/${id}/copy`,
  aVerifier: 'documents/a-verifier',
  nonLus: 'documents/non-lus',
  ouvert: (id: string) => `documents/${id}/ouvert`,
  relire: (id: string) => `documents/${id}/relire`,
  decrire: (id: string) => `documents/${id}/decrire`,
  redecrire: (id: string) => `documents/${id}/redecrire`,
  comparer: (id: string) => `documents/${id}/comparer`,
  ignorerFait: (id: string, factId: string) =>
    `documents/${id}/faits/${factId}/ignorer`,
  ranger: (id: string) => `documents/${id}/ranger`,
  ecarterRangement: (id: string) => `documents/${id}/rangement/ecarter`,
  ecarterDoublon: (id: string) => `documents/${id}/doublon/ecarter`,
  aRanger: 'documents/a-ranger',
  sansRangement: 'documents/sans-rangement',
  rangementsRattraper: 'documents/rangements/rattraper',
  sansNotice: 'documents/sans-notice',
  avecNotice: 'documents/avec-notice',
  noticesRattraper: 'documents/notices/rattraper',
  recherche: 'documents/recherche',
} as const;

/** Combien de Notices absentes le rattrapage a lancé. */
export type NoticeRattrapageResponse = {
  started: number;
};

/** Combien de rangements le rattrapage a lancés. */
export type RangementRattrapageResponse = {
  started: number;
};

/** Bornes de `q` pour `GET /documents/recherche?q=`, après `trim`. */
export const documentSearchQueryLength = { min: 2, max: 200 } as const;

/** Page où la recherche a trouvé le texte, avec un court extrait (pas le texte complet). */
export type DocumentSearchPage = {
  page: number;
  excerpt: string;
};

/**
 * Document actif du User qui correspond à la recherche (texte lu, titre ou nom de fichier).
 * `pages` est vide si seuls le titre ou le nom de fichier correspondent.
 */
export type DocumentSearchResult = DocumentSummary & {
  pages: DocumentSearchPage[];
  /** Vrai quand aucun mot ne correspondait : le Document a été rapproché par le sens. */
  byMeaning?: boolean;
};

/** `GET /documents?location=root` : seulement les Documents sans Folder. Sans paramètre : tous. */
export type DocumentListLocation = 'root';

export type ReadingStatus = 'en_analyse' | 'pret' | 'illisible';

/** D'où vient le Document. Une Copie est toujours `manuel`. */
export type DocumentSource = 'manuel' | 'gmail';

/** Document exposé au client — jamais storageKey ni credentials MinIO. */
export type DocumentSummary = {
  id: string;
  title: string;
  readingStatus: ReadingStatus;
  favori: boolean;
  mimeType: string;
  sizeBytes: number;
  originalFilename: string;
  /** Emplacement unique : null = racine « Mes documents ». */
  folderId: string | null;
  /** Null tant que la fiche n'a pas été ouverte : pastille « Nouveau », vue Non lus. */
  openedAt: string | null;
  /** Vrai quand une proposition de rangement est ouverte. Absent si la liste ne la calcule pas. */
  aRanger?: boolean;
  /** `gmail` : relevé depuis la Boîte. Pastille « Mail ». */
  source: DocumentSource;
  createdAt: string;
  updatedAt: string;
};

/** Fait retenu dans une Notice. La page est celle du Document, à partir de 1. */
export type NoticeFact = {
  /** Présent une fois le fait enregistré. Sert à l'ignorer. */
  id?: string;
  label: string;
  value: string;
  page: number;
};

/**
 * Ce que le Document est, une fois prêt. `null` tant qu'aucune Notice n'est posée.
 * Pas le texte intégral des pages.
 */
export type DocumentNotice = {
  type: string;
  summary: string | null;
  /** Change quand la Notice est remplacée. Sert à suivre « Décrire à nouveau ». */
  updatedAt?: string;
  facts: NoticeFact[];
};

/**
 * Folder proposé pour un Document à la racine. Jamais appliqué sans l'utilisateur.
 * `path` va de la racine au Folder visé, avec les noms existants quand ils sont trouvés.
 */
export type DocumentRangement = {
  path: string[];
  /** Vrai quand au moins un Folder du chemin sera créé à l'acceptation. */
  nouveau: boolean;
  /** Dossiers en fin de chemin qui seront créés. 0 si le Folder existe déjà. */
  aCreer: number;
  /** Pourquoi ce chemin (faits / dossier existant). Absent si inconnu. */
  reason?: string | null;
};

/** Document à la racine dont le rangement proposé est encore ouvert. */
export type DocumentARanger = DocumentSummary & {
  rangement: DocumentRangement;
};

/** Lien Démarche exposé sur la fiche Document (sans les docs de la Démarche). */
export type DocumentDemarcheLink = {
  id: string;
  name: string;
};

/** Suggestion d’ajout à une Démarche en cours (heuristique, pas un effet). */
export type DocumentDemarcheSuggestion = {
  id: string;
  name: string;
  reason: string;
};

/**
 * Suspicion post-Notice : un autre Document semble être le même papier.
 * Toujours avec `other` consultable. Distinct de « À comparer ».
 */
export type DocumentPossibleDoublon = {
  other: { id: string; title: string };
  reason: string | null;
};

/** Fiche : le résumé du Document plus sa Notice. Les listes restent un `DocumentSummary`. */
export type DocumentDetail = DocumentSummary & {
  notice: DocumentNotice | null;
  /** Proposition ouverte. `null` s'il n'y en a pas, ou si elle a été écartée. */
  rangement: DocumentRangement | null;
  /** Suspicion ouverte (même type + émetteur + date + montant). */
  possibleDoublon: DocumentPossibleDoublon | null;
  /** Démarches en cours qui lient déjà ce Document. */
  demarches: DocumentDemarcheLink[];
  /** Démarches en cours proches (Notice / titre), hors celles déjà liées. */
  demarcheSuggestions: DocumentDemarcheSuggestion[];
};

/** Un côté d'un écart. `null` : rien de cité pour ce Document, sans dire qu'il ne l'a pas. */
export type ComparisonSide = {
  value: string;
  page: number;
};

/** Au moins deux Documents, au plus quatre (lisibilité + coût modèle). */
export const COMPARISON_MIN_DOCUMENTS = 2;
export const COMPARISON_MAX_DOCUMENTS = 4;

/** Court objectif saisi par l’utilisateur pour orienter les écarts. */
export const COMPARISON_FOCUS_MAX = 280;

/** Nettoie un focus de comparaison, ou `null` s’il est vide. */
export function sanitizeComparisonFocus(
  raw: string | null | undefined,
): string | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, COMPARISON_FOCUS_MAX);
  return cleaned.length > 0 ? cleaned : null;
}

/**
 * Écart aligné sur les Documents, dans le même ordre.
 * `sides.length` === `documents.length`.
 */
export type ComparisonLine = {
  label: string;
  sides: Array<ComparisonSide | null>;
};

/** Un Document de la Comparaison. Le premier est celui d'où part la demande. */
export type ComparisonDocument = {
  id: string;
  title: string;
  /** Type de la Notice. */
  type: string;
  mimeType: string;
};

/**
 * Lecture ponctuelle de 2 à 4 Documents. Rien n'est enregistré.
 * `lines` vide : aucun écart cité.
 */
export type Comparison = {
  documents: ComparisonDocument[];
  lines: ComparisonLine[];
};

/**
 * Autres Documents à comparer (1 à 3).
 * Le premier est l'identifiant du chemin.
 */
export type CompareDocumentsRequest = {
  documentIds: string[];
  /** Objectif court optionnel (ex. « cotisations et franchise »). */
  focus?: string;
};

/**
 * Propositions de comparaison (même type + contexte / temporalité).
 * Calculées côté API ; le web n'infère pas.
 */
export const comparisonPaths = {
  proposals: 'comparisons/proposals',
  ecarter: 'comparisons/proposals/ecarter',
} as const;

/** Un côté d'une proposition — pas le fichier. */
export type ComparisonProposalDocument = {
  id: string;
  title: string;
  type: string;
};

/**
 * Paire à proposer : `documentA` est l'ancre (souvent le plus récent),
 * `href` ouvre la lecture ponctuelle Comparer.
 */
export type ComparisonProposal = {
  documentA: ComparisonProposalDocument;
  documentB: ComparisonProposalDocument;
  /** Type Notice partagé (libellé d'origine de A). */
  type: string;
  /** Phrase courte pour la carte. */
  reason: string;
  href: string;
};

export type ComparisonProposalsResponse = {
  proposals: ComparisonProposal[];
};

/** Écarter une paire (ne plus la proposer). */
export type EcarterComparisonProposalRequest = {
  documentId: string;
  otherId: string;
};

export type DocumentDownloadResponse = {
  url: string;
  expiresAt: string;
};

/** Au moins un champ. `folderId: null` déplace vers la racine. */
export type UpdateDocumentRequest = {
  favori?: boolean;
  folderId?: string | null;
  /** Titre affiché (pas le nom de fichier d’origine). */
  title?: string;
};

/** Crée un Document distinct (octets dupliqués) à l'emplacement cible. */
export type CopyDocumentRequest = {
  folderId: string | null;
};

export const corbeillePaths = {
  root: 'corbeille',
  restore: (id: string) => `corbeille/${id}/restore`,
  /** Destruction définitive de toute la Corbeille du User (session). */
  vider: 'corbeille/vider',
  purge: 'internal/corbeille/purge',
} as const;

/** Document en Corbeille : supprimé le `deletedAt`, détruit définitivement le `purgeAt`. */
export type CorbeilleItem = DocumentSummary & {
  /** Nom du Folder d'origine ; null = racine, ou Folder supprimé depuis (restauration à la racine). */
  folderName: string | null;
  deletedAt: string;
  purgeAt: string;
};

export type CorbeillePurgeResponse = {
  purged: number;
  failed: number;
};

export const alertePaths = {
  root: 'alertes',
  dismiss: (id: string) => `alertes/${id}/dismiss`,
} as const;

/** `urgente` : date limite ou somme encore due. `a_noter` : fait utile, sans échéance. */
export type AlertePriority = 'urgente' | 'a_noter';

/** Alerte exposée au client — cite Document + page, pas de jugement juridique. */
export type AlerteSummary = {
  id: string;
  documentId: string;
  page: number;
  message: string;
  priority: AlertePriority;
  /** Date limite `AAAA-MM-JJ`, seulement pour une urgente. */
  dueOn: string | null;
  dismissedAt: string | null;
  createdAt: string;
};

export type CreateAlerteRequest = {
  documentId: string;
  page: number;
  message: string;
  priority?: AlertePriority;
  dueOn?: string | null;
};

/** Plafond d'étapes par Démarche (file courte, pas une todo app). */
export const demarcheStepLimit = 7 as const;

export const demarchePaths = {
  root: 'demarches',
  byId: (id: string) => `demarches/${id}`,
  documents: (id: string) => `demarches/${id}/documents`,
  document: (id: string, documentId: string) =>
    `demarches/${id}/documents/${documentId}`,
  steps: (id: string) => `demarches/${id}/steps`,
  step: (id: string, stepId: string) => `demarches/${id}/steps/${stepId}`,
  reorderSteps: (id: string) => `demarches/${id}/steps/reorder`,
} as const;

/** Seul l'utilisateur pose cet état. Une date limite dépassée ne le change pas. */
export type DemarcheState = 'en_cours' | 'terminee';

/** Étape ordonnée. `doneAt` null = à faire. */
export type DemarcheStep = {
  id: string;
  label: string;
  position: number;
  /** ISO, ou null si non cochée. */
  doneAt: string | null;
};

/** Démarche en liste : pas les Documents ni les Alertes. */
export type DemarcheSummary = {
  id: string;
  name: string;
  /** Date limite `AAAA-MM-JJ`, ou null si aucune. */
  dueOn: string | null;
  /**
   * Première étape non faite (dérivée). Null s'il n'y en a pas.
   * Pas un champ éditable : on crée / coche des Étapes.
   */
  nextAction: string | null;
  state: DemarcheState;
  updatedAt: string;
  /** Documents liés hors Corbeille. */
  documentCount: number;
};

/** Document lié à une Démarche, avec la date d'ajout (ordre d'affichage). */
export type DemarcheDocumentSummary = DocumentSummary & {
  addedAt: string;
};

/**
 * Détail : la Démarche, ses Documents hors Corbeille (ordre d'ajout),
 * ses Étapes (ordre `position`), et les Alertes ouvertes de ces Documents.
 */
export type DemarcheDetail = DemarcheSummary & {
  documents: DemarcheDocumentSummary[];
  alertes: AlerteSummary[];
  steps: DemarcheStep[];
};

export type CreateDemarcheRequest = {
  name: string;
  /** Date limite `AAAA-MM-JJ`. Absente ou null = pas de date. */
  dueOn?: string | null;
};

/** Au moins un champ. `dueOn: null` efface. */
export type UpdateDemarcheRequest = {
  name?: string;
  dueOn?: string | null;
  state?: DemarcheState;
};

export type CreateDemarcheStepRequest = {
  label: string;
};

/** Au moins un champ. `done: false` décoche. */
export type UpdateDemarcheStepRequest = {
  label?: string;
  done?: boolean;
};

/** Nouvel ordre complet des ids d'étapes (toutes celles de la Démarche). */
export type ReorderDemarcheStepsRequest = {
  stepIds: string[];
};

export type AddDemarcheDocumentRequest = {
  documentId: string;
};

export const boitePaths = {
  root: 'boites',
  byId: (id: string) => `boites/${id}`,
  gmailAutoriser: 'boites/gmail/autoriser',
  gmailRetour: 'boites/gmail/retour',
  relever: (id: string) => `boites/${id}/relever`,
  brouillons: (id: string) => `boites/${id}/brouillons`,
} as const;

/** Plafonds brouillon Gmail (Documents en PJ). */
export const BOITE_BROUILLON_MAX_DOCS = 10;
export const BOITE_BROUILLON_MAX_BYTES = 20 * 1024 * 1024;

/**
 * Une Boîte Gmail exposée au web. Jamais le jeton.
 * `folderId` null = dépôt à la racine « Mes documents ».
 */
export type BoiteSummary = {
  id: string;
  email: string;
  connectedAt: string;
  lastReleveAt: string | null;
  folderId: string | null;
  /** Nom du Folder cible, si lié. */
  folderName: string | null;
  mailDocumentCount: number;
  recentMail: DocumentSummary[];
};

/**
 * Liste des Boîtes du User.
 * `disponible` est faux tant que le serveur n'a pas de clé ni de client Google.
 */
export type BoiteList = {
  disponible: boolean;
  boites: BoiteSummary[];
};

/** Lier / détacher le Folder cible d'une Boîte. `folderId: null` = racine. */
export type UpdateBoiteRequest = {
  folderId: string | null;
};

/** URL Google vers laquelle le navigateur doit aller. */
export type BoiteAutorisation = {
  url: string;
};

/** Résultat d'un relevé manuel. Lecture seule ; rien n'est écrit dans Gmail. */
export type BoiteReleve = {
  imported: number;
  messages: number;
  /** Pièces ignorées : même empreinte qu’un Document actif déjà chez le User. */
  skippedDuplicates: number;
  /** Premier Document déjà présent (skip hash) ; pour le toast « Voir l’existant ». */
  skippedDuplicateDocumentId: string | null;
};

/**
 * Créer un brouillon Gmail avec Documents en pièces jointes.
 * `to` : une ou plusieurs adresses, séparées par virgule ou point-virgule.
 */
export type CreateBoiteBrouillonRequest = {
  documentIds: string[];
  to: string;
  subject?: string;
  body?: string;
};

/** Brouillon créé — Ordo n’envoie pas ; ouvrir Gmail pour relire / envoyer. */
export type BoiteBrouillon = {
  draftId: string;
  messageId: string | null;
  /** Lien vers Gmail (brouillons / compose), avec l’adresse de la Boîte. */
  openUrl: string;
};

/** Plafond de Signatures par User (stockage hors biblio). */
export const signatureLimits = {
  maxPerUser: 5,
  maxBytes: 2 * 1024 * 1024,
} as const;

export const signaturePaths = {
  root: 'signatures',
  byId: (id: string) => `signatures/${id}`,
  download: (id: string) => `signatures/${id}/download`,
  /** PNG binaire via session (proxy web) — pas d’URL MinIO. */
  fichier: (id: string) => `signatures/${id}/fichier`,
} as const;

/** Signature exposée au web — jamais de clé MinIO. */
export type SignatureSummary = {
  id: string;
  label: string;
  mimeType: string;
  width: number;
  height: number;
  createdAt: string;
};

export type UpdateSignatureRequest = {
  label: string;
};

/** Métadonnées : `url` = chemin API relatif (`signatures/:id/fichier`), jamais MinIO. */
export type SignatureDownloadResponse = {
  url: string;
  expiresAt: string;
};

export const outilsPaths = {
  signer: 'outils/signer',
  compresser: 'outils/compresser',
} as const;

/** Placement normalisé (origine coin haut-gauche de la page, 0–1). */
export type SignaturePlacement = {
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type SignerDocumentRequest = {
  documentId: string;
  signatureId: string;
  placements: SignaturePlacement[];
};

export type CompressLevel = 'peu' | 'moyen' | 'beaucoup';

export type CompresserDocumentRequest = {
  documentId: string;
  level: CompressLevel;
};

/** Résultat d’un Outil : nouveau Document + tailles utiles à l’UI. */
export type OutilDocumentResult = {
  document: DocumentSummary;
  sizeBytesBefore: number;
  sizeBytesAfter: number;
};
