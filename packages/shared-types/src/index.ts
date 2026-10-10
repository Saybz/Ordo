export const healthPath = 'health';

export type HealthResponse = {
  status: 'ok';
};

export function buildHealthResponse(): HealthResponse {
  return { status: 'ok' };
}

export const authPaths = {
  register: 'auth/register',
  login: 'auth/login',
  logout: 'auth/logout',
  me: 'auth/me',
} as const;

/** User exposé au client — jamais le hash du mot de passe. */
export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
};

export type RegisterRequest = {
  email: string;
  password: string;
  displayName: string;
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
  };
}

export const folderPaths = {
  root: 'folders',
  byId: (id: string) => `folders/${id}`,
} as const;

/** Folder exposé en liste (pas le sous-arbre Documents). */
export type FolderSummary = {
  id: string;
  name: string;
  parentId: string | null;
};

/** Document lié directement à un Folder (liste = liens directs). */
export type FolderDocumentSummary = {
  id: string;
  title: string;
};

/** Détail Folder : enfants Folder directs + Documents liés en direct. */
export type FolderDetail = FolderSummary & {
  children: FolderSummary[];
  documents: FolderDocumentSummary[];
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
  aVerifier: 'documents/a-verifier',
} as const;

export type ReadingStatus = 'en_analyse' | 'pret' | 'illisible';

/** Document exposé au client — jamais storageKey ni credentials MinIO. */
export type DocumentSummary = {
  id: string;
  title: string;
  readingStatus: ReadingStatus;
  favori: boolean;
  mimeType: string;
  sizeBytes: number;
  originalFilename: string;
  createdAt: string;
};

export type DocumentDownloadResponse = {
  url: string;
  expiresAt: string;
};

export type UpdateDocumentRequest = {
  favori: boolean;
};

export const corbeillePaths = {
  purge: 'internal/corbeille/purge',
} as const;

export type CorbeillePurgeResponse = {
  purged: number;
  failed: number;
};

export const alertePaths = {
  root: 'alertes',
  dismiss: (id: string) => `alertes/${id}/dismiss`,
} as const;

/** Alerte exposée au client — cite Document + page, pas de jugement juridique. */
export type AlerteSummary = {
  id: string;
  documentId: string;
  page: number;
  message: string;
  dismissedAt: string | null;
  createdAt: string;
};

export type CreateAlerteRequest = {
  documentId: string;
  page: number;
  message: string;
};
