'use client';

import { useState } from 'react';
import { FolderInput, Pencil, Trash2 } from 'lucide-react';
import type { FolderSummary } from '@ordo/shared-types';
import {
  DeleteFolderDialog,
  MoveFolderDialog,
} from '@/components/folders/folder-dialogs';
import { RowMenu } from '@/components/ui/row-menu';
import { useToast } from '@/components/ui/toast-provider';
import { deleteFolder, updateFolder } from '@/lib/api/folders';
import { documentLocationLabel } from '@/lib/folders-tree';
import { tapHaptic, warnHaptic } from '@/lib/haptic';

type FolderRowActionsProps = {
  folder: FolderSummary;
  allFolders: FolderSummary[];
  onChanged: () => void | Promise<void>;
  /** Passe le nom en champ inline (liste). */
  onRename?: () => void;
  /** Grille : ⋯ · Liste : ⋮. */
  ellipsis?: 'vertical' | 'horizontal';
};

/** Menu ⋮ d'une ligne Folder : renommer, déplacer ou supprimer. */
export function FolderRowActions({
  folder,
  allFolders,
  onChanged,
  onRename,
  ellipsis = 'vertical',
}: FolderRowActionsProps) {
  const toast = useToast();
  const [moveOpen, setMoveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <RowMenu
        label={`Actions pour ${folder.name}`}
        ellipsis={ellipsis}
        items={[
          ...(onRename
            ? [
                {
                  label: 'Renommer',
                  icon: <Pencil className="h-4 w-4 shrink-0" aria-hidden />,
                  onSelect: onRename,
                },
              ]
            : []),
          {
            label: 'Déplacer vers…',
            icon: <FolderInput className="h-4 w-4 shrink-0" aria-hidden />,
            onSelect: () => setMoveOpen(true),
          },
          {
            label: 'Supprimer',
            icon: <Trash2 className="h-4 w-4 shrink-0" aria-hidden />,
            onSelect: () => setDeleteOpen(true),
            tone: 'danger' as const,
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
          tapHaptic();
          toast({
            message: `Dossier « ${folder.name} » déplacé vers ${documentLocationLabel(allFolders, parentId)}`,
          });
          await onChanged();
        }}
      />
      <DeleteFolderDialog
        open={deleteOpen}
        folderName={folder.name}
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          await deleteFolder(folder.id);
          warnHaptic();
          toast({
            message: `Dossier « ${folder.name} » supprimé · documents en Corbeille`,
          });
          await onChanged();
        }}
      />
    </>
  );
}
