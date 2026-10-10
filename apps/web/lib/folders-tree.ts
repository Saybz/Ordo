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
