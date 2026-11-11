export type FolderNode = {
  id: string;
  name: string;
  parentId: string | null;
};

/** Même Folder au même niveau : la casse, les accents et les espaces ne comptent pas. */
export function folderKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Noms depuis la racine jusqu’au Folder donné. Vide si l’id est inconnu. */
export function pathOfFolder(
  folders: readonly FolderNode[],
  folderId: string,
): string[] {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const names: string[] = [];
  const seen = new Set<string>();
  let current: FolderNode | undefined = byId.get(folderId);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    names.unshift(current.name);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return names;
}

/** Chemins complets (« Impôts / 2026 »), triés. Ce que le modèle voit des Folders. */
export function listFolderPaths(folders: readonly FolderNode[]): string[] {
  return folders
    .map((folder) => pathOfFolder(folders, folder.id).join(' / '))
    .filter((path) => path.length > 0)
    .sort((a, b) => a.localeCompare(b, 'fr'));
}

export type ResolvedPath = {
  /** Folders déjà présents, depuis la racine. */
  existing: FolderNode[];
  /** Noms à créer sous le dernier Folder existant. */
  missing: string[];
};

/**
 * Descend l'arbre tant qu'un enfant porte le même nom ; le reste est à créer.
 * Deux homonymes au même niveau : le premier de la liste gagne (les plus anciens d'abord).
 */
export function resolvePath(
  folders: readonly FolderNode[],
  path: readonly string[],
): ResolvedPath {
  const existing: FolderNode[] = [];
  let parentId: string | null = null;
  for (let index = 0; index < path.length; index += 1) {
    const key = folderKey(path[index] ?? '');
    const match = folders.find(
      (folder) =>
        folder.parentId === parentId && folderKey(folder.name) === key,
    );
    if (!match) {
      return { existing, missing: path.slice(index) };
    }
    existing.push(match);
    parentId = match.id;
  }
  return { existing, missing: [] };
}
