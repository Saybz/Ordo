import {
  folderKey,
  listFolderPaths,
  pathOfFolder,
  resolvePath,
} from './folder-paths';

const folders = [
  { id: 'f1', name: 'Impôts', parentId: null },
  { id: 'f2', name: '2025', parentId: 'f1' },
  { id: 'f3', name: 'Logement', parentId: null },
];

describe('folder paths', () => {
  it('ignores case, accents and spaces', () => {
    expect(folderKey('  IMPOTS ')).toBe(folderKey('Impôts'));
  });

  it('lists full paths in order', () => {
    expect(listFolderPaths(folders)).toEqual([
      'Impôts',
      'Impôts / 2025',
      'Logement',
    ]);
  });

  it('rebuilds the path of a Folder id', () => {
    expect(pathOfFolder(folders, 'f2')).toEqual(['Impôts', '2025']);
    expect(pathOfFolder(folders, 'missing')).toEqual([]);
  });

  it('resolves an existing path with the existing names', () => {
    const resolved = resolvePath(folders, ['impots', '2025']);
    expect(resolved.existing.map((folder) => folder.id)).toEqual(['f1', 'f2']);
    expect(resolved.missing).toEqual([]);
  });

  it('keeps what is missing below the last existing Folder', () => {
    const resolved = resolvePath(folders, ['Impôts', '2026']);
    expect(resolved.existing.map((folder) => folder.id)).toEqual(['f1']);
    expect(resolved.missing).toEqual(['2026']);
  });

  it('does not match a Folder with the same name at another level', () => {
    const resolved = resolvePath(folders, ['2025']);
    expect(resolved.existing).toEqual([]);
    expect(resolved.missing).toEqual(['2025']);
  });
});
