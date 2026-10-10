'use client';

import { useState } from 'react';
import { FolderInput, Trash2 } from 'lucide-react';
import type { FolderSummary } from '@ordo/shared-types';
import {
  DeleteFolderDialog,
  MoveFolderDialog,
} from '@/components/folders/folder-dialogs';
import { RowMenu } from '@/components/ui/row-menu';
import { deleteFolder, updateFolder } from '@/lib/api/folders';

type FolderRowActionsProps = {
  folder: FolderSummary;
  allFolders: FolderSummary[];
  onChanged: () => void | Promise<void>;
};

/** Menu ⋮ d'une ligne Folder : déplacer ou supprimer le dossier avec son contenu. */
export function FolderRowActions({
  folder,
  allFolders,
  onChanged,
}: FolderRowActionsProps) {
  const [moveOpen, setMoveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <RowMenu
        label={`Actions pour ${folder.name}`}
        items={[
          {
            label: 'Déplacer vers…',
            icon: <FolderInput className="h-4 w-4 shrink-0" aria-hidden />,
            onSelect: () => setMoveOpen(true),
          },
          {
            label: 'Supprimer',
            icon: <Trash2 className="h-4 w-4 shrink-0" aria-hidden />,
            onSelect: () => setDeleteOpen(true),
            tone: 'danger',
          },
        ]}
      />
      <MoveFolderDialog
        open={moveOpen}
        folderId={folder.id}
        currentParentId={folder.parentId}
        allFolders={allFolders}
        onClose={() => setMoveOpen(false)}
        onSubmit={async (parentId) => {
          await updateFolder(folder.id, { parentId });
          await onChanged();
        }}
      />
      <DeleteFolderDialog
        open={deleteOpen}
        folderName={folder.name}
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          await deleteFolder(folder.id);
          await onChanged();
        }}
      />
    </>
  );
}
