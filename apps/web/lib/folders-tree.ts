import type { FolderSummary } from '@ordo/shared-types';

/** Document ou Folder glissé depuis la bibliothèque. */
export type LibraryDragData =
  | {
      kind: 'document';
      id: string;
      title: string;
      folderId: string | null;
    }
  | {
      kind: 'folder';
      id: string;
      name: string;
      parentId: string | null;
    };

/** Cible de dépôt : un Folder ou la racine « Mes documents ». */
export type LibraryDropData =
  { kind: 'folder'; folderId: string } | { kind: 'root' };

/** Ids du dossier et de tous ses descendants (pour exclure les cibles de déplacement). */
export function collectDescendantIds(
  folders: FolderSummary[],
  folderId: string,
): Set<string> {
  const childrenByParent = new Map<string, FolderSummary[]>();
  for (const f of folders) {
    if (f.parentId == null) continue;
    const list = childrenByParent.get(f.parentId) ?? [];
    list.push(f);
    childrenByParent.set(f.parentId, list);
  }

  const blocked = new Set<string>([folderId]);
  const queue = [folderId];
  while (queue.length > 0) {
    const id = queue.pop()!;
    for (const child of childrenByParent.get(id) ?? []) {
      if (!blocked.has(child.id)) {
        blocked.add(child.id);
        queue.push(child.id);
      }
    }
  }
  return blocked;
}

/**
 * True si le dépôt déplacerait réellement l’élément sans cycle.
 * Même emplacement → false (no-op). Folder sous soi / descendant → false.
 */
export function isValidLibraryDrop(
  drag: LibraryDragData,
  drop: LibraryDropData,
  allFolders: FolderSummary[],
): boolean {
  const targetId = drop.kind === 'root' ? null : drop.folderId;

  if (drag.kind === 'document') {
    return drag.folderId !== targetId;
  }

  if (drag.parentId === targetId) return false;
  if (targetId == null) return true;
  if (targetId === drag.id) return false;
  return !collectDescendantIds(allFolders, drag.id).has(targetId);
}

/** Ancêtres du dossier, de la racine vers le parent immédiat (sans le dossier courant). */
export function buildFolderAncestors(
  folders: FolderSummary[],
  folderId: string,
): FolderSummary[] {
  const byId = new Map(folders.map((f) => [f.id, f]));
  const current = byId.get(folderId);
  if (!current) return [];

  const chain: FolderSummary[] = [];
  let parentId = current.parentId;
  const seen = new Set<string>();
  while (parentId != null && !seen.has(parentId)) {
    seen.add(parentId);
    const parent = byId.get(parentId);
    if (!parent) break;
    chain.unshift(parent);
    parentId = parent.parentId;
  }
  return chain;
}

/** Emplacement affiché : « Mes documents » ou « Impôts / 2026 ». */
export function documentLocationLabel(
  folders: FolderSummary[],
  folderId: string | null,
): string {
  if (folderId == null) return 'Mes documents';
  const current = folders.find((f) => f.id === folderId);
  if (!current) return 'Mes documents';
  return [...buildFolderAncestors(folders, folderId), current]
    .map((f) => f.name)
    .join(' / ');
}

/** Options de sélecteur « A / B / C » : un dossier homonyme reste identifiable par son chemin. */
export function buildFolderPathOptions(
  folders: FolderSummary[],
): { id: string; label: string }[] {
  return folders
    .map((f) => ({
      id: f.id,
      label: [...buildFolderAncestors(folders, f.id), f]
        .map((x) => x.name)
        .join(' / '),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'fr'));
}

/** Enfants directs d’un parent (null = racine), triés par nom. */
export function listChildFolders(
  folders: FolderSummary[],
  parentId: string | null,
): FolderSummary[] {
  return folders
    .filter((f) => f.parentId === parentId)
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

export type FolderSearchHit = {
  id: string;
  name: string;
  /** Chemin complet « A / B / C ». */
  label: string;
};

/** Recherche par nom ou chemin (sans accents, insensible à la casse). */
export function searchFolders(
  folders: FolderSummary[],
  query: string,
): FolderSearchHit[] {
  const needle = foldFolderQuery(query);
  if (!needle) return [];
  return folders
    .map((f) => {
      const label = [...buildFolderAncestors(folders, f.id), f]
        .map((x) => x.name)
        .join(' / ');
      return { id: f.id, name: f.name, label };
    })
    .filter(
      (hit) =>
        foldFolderQuery(hit.name).includes(needle) ||
        foldFolderQuery(hit.label).includes(needle),
    )
    .sort((a, b) => a.label.localeCompare(b.label, 'fr'));
}

function foldFolderQuery(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
}

/** Profondeur dans l’arbre (racine = 0). */
export function folderDepth(
  folders: FolderSummary[],
  folderId: string | null,
): number {
  if (folderId == null) return 0;
  return buildFolderAncestors(folders, folderId).length + 1;
}

/** Sens du parcours pour une animation avant / arrière. */
export function inferFolderNavDirection(
  folders: FolderSummary[],
  fromId: string | null,
  toId: string | null,
): 'forward' | 'back' {
  return folderDepth(folders, toId) >= folderDepth(folders, fromId)
    ? 'forward'
    : 'back';
}
