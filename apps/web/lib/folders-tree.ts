import type { FolderSummary } from '@ordo/shared-types';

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
