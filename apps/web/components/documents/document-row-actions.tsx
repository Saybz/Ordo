'use client';

import { useCallback, useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  Copy,
  Download,
  FileSignature,
  Flag,
  FolderInput,
  GitCompare,
  Mail,
  Minimize2,
  Pencil,
  Share2,
  Star,
  Trash2,
} from 'lucide-react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { AddToDemarchePicker } from '@/components/demarches/add-to-demarche-picker';
import { ComparePicker } from '@/components/documents/compare-picker';
import { DeleteDocumentDialog } from '@/components/documents/delete-document-dialog';
import {
  FolderPicker,
  type FolderCreateMode,
} from '@/components/folders/folder-picker';
import { Modal } from '@/components/ui/modal';
import { RowMenu } from '@/components/ui/row-menu';
import { useToast } from '@/components/ui/toast-provider';
import { copyDocument, updateDocument } from '@/lib/api/documents';
import { createFolder } from '@/lib/api/folders';
import { comparisonHref } from '@/lib/comparison-href';
import { documentLocationLabel } from '@/lib/folders-tree';
import { tapHaptic } from '@/lib/haptic';
import { LIBRARY_SHARE_MAX, shareLibraryDocuments } from '@/lib/library-share';
import { requestSendMail } from '@/lib/send-mail-request';
import { useCanShareFiles } from '@/lib/use-can-share-files';

type Mode = 'move' | 'copy';

const menuIconClass = 'h-4 w-4 shrink-0';

const btnPrimary =
  'rounded-xl bg-[var(--action-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:opacity-60';

const btnSecondary =
  'rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]';

const copy: Record<
  Mode,
  { title: string; submit: string; pending: string; hint: string }
> = {
  move: {
    title: 'Déplacer le document',
    submit: 'Déplacer',
    pending: 'Déplacement…',
    hint: 'La destination est le dossier affiché. Entrez dans un sous-dossier pour aller plus loin.',
  },
  copy: {
    title: 'Copier le document',
    submit: 'Copier',
    pending: 'Copie…',
    hint: 'Copie distincte (sans favori ni alertes) vers le dossier affiché. L’original ne change pas.',
  },
};

type DocumentRowActionsProps = {
  doc: DocumentSummary;
  folders: FolderSummary[];
  /** Recharge la liste après un déplacement, une copie, une suppression ou son annulation. */
  onChanged: () => void | Promise<void>;
  /** Passe le titre en champ inline (liste) ou ouvre le rename fiche. */
  onRename?: () => void;
  /** Grille : ⋯ · Liste : ⋮. */
  ellipsis?: 'vertical' | 'horizontal';
  /**
   * `list` = triage (renommer / déplacer / copier / supprimer).
   * `detail` = atelier (+ démarche, comparer, favori, télécharger).
   */
  variant?: 'list' | 'detail';
  /** Favori + téléchargement (fiche mobile, variant detail). */
  fileCare?: {
    onToggleFavori: () => void;
    onDownload: () => void;
  };
};

/** Menu ⋮ Document — socle commun ; métier seulement en `detail`. */
export function DocumentRowActions({
  doc,
  folders,
  onChanged,
  onRename,
  ellipsis = 'vertical',
  variant = 'list',
  fileCare,
}: DocumentRowActionsProps) {
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const canShare = useCanShareFiles();
  const [mode, setMode] = useState<Mode | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [demarcheOpen, setDemarcheOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const isDetail = variant === 'detail';
  const canCompare = isDetail && doc.readingStatus === 'pret';
  const isPdf = doc.mimeType === 'application/pdf';
  const canSendMail = user?.role !== 'demo';

  async function onShare() {
    try {
      const result = await shareLibraryDocuments([doc]);
      if (result === 'shared') tapHaptic();
      else if (result === 'unsupported') {
        toast({
          message:
            'Partage indisponible sur cet appareil — utilisez Télécharger.',
        });
      } else if (result === 'too_many') {
        toast({
          message: `Partagez au plus ${LIBRARY_SHARE_MAX} documents à la fois.`,
        });
      }
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Partage impossible',
      });
    }
  }

  return (
    <>
      <RowMenu
        label={`Actions pour ${doc.title}`}
        ellipsis={ellipsis}
        items={[
          ...(onRename
            ? [
                {
                  label: 'Renommer',
                  icon: <Pencil className={menuIconClass} aria-hidden />,
                  onSelect: onRename,
                },
              ]
            : []),
          {
            label: 'Déplacer vers…',
            icon: <FolderInput className={menuIconClass} aria-hidden />,
            onSelect: () => setMode('move'),
          },
          {
            label: 'Copier vers…',
            icon: <Copy className={menuIconClass} aria-hidden />,
            onSelect: () => setMode('copy'),
          },
          ...(canShare
            ? [
                {
                  label: 'Partager…',
                  icon: <Share2 className={menuIconClass} aria-hidden />,
                  onSelect: () => void onShare(),
                },
              ]
            : []),
          ...(canSendMail
            ? [
                {
                  label: 'Envoyer par mail…',
                  icon: <Mail className={menuIconClass} aria-hidden />,
                  onSelect: () => requestSendMail([doc]),
                },
              ]
            : []),
          ...(isDetail
            ? [
                {
                  label: 'Ajouter à une Démarche…',
                  icon: <Flag className={menuIconClass} aria-hidden />,
                  onSelect: () => setDemarcheOpen(true),
                },
              ]
            : []),
          ...(canCompare
            ? [
                {
                  label: 'Comparer avec…',
                  icon: <GitCompare className={menuIconClass} aria-hidden />,
                  onSelect: () => setCompareOpen(true),
                },
              ]
            : []),
          ...(isDetail && isPdf
            ? [
                {
                  label: 'Signer…',
                  icon: <FileSignature className={menuIconClass} aria-hidden />,
                  onSelect: () =>
                    router.push(`/outils/signer?documentId=${doc.id}`),
                },
                {
                  label: 'Compresser…',
                  icon: <Minimize2 className={menuIconClass} aria-hidden />,
                  onSelect: () =>
                    router.push(`/outils/compresser?documentId=${doc.id}`),
                },
              ]
            : []),
          ...(isDetail && fileCare
            ? [
                {
                  label: doc.favori
                    ? 'Retirer des favoris'
                    : 'Ajouter aux favoris',
                  icon: (
                    <Star
                      className={
                        doc.favori
                          ? `${menuIconClass} fill-[var(--status-warning-accent)] text-[var(--status-warning-accent)]`
                          : menuIconClass
                      }
                      strokeWidth={1.75}
                      aria-hidden
                    />
                  ),
                  onSelect: fileCare.onToggleFavori,
                },
                {
                  label: 'Télécharger',
                  icon: <Download className={menuIconClass} aria-hidden />,
                  onSelect: fileCare.onDownload,
                },
              ]
            : []),
          {
            label: 'Supprimer',
            icon: <Trash2 className={menuIconClass} aria-hidden />,
            onSelect: () => setDeleting(true),
            tone: 'danger' as const,
          },
        ]}
      />
      {mode ? (
        <DocumentLocationDialog
          mode={mode}
          doc={doc}
          folders={folders}
          onClose={() => setMode(null)}
          onDone={onChanged}
        />
      ) : null}
      {deleting ? (
        <DeleteDocumentDialog
          doc={doc}
          onClose={() => setDeleting(false)}
          onDeleted={onChanged}
          onRestored={onChanged}
        />
      ) : null}
      {demarcheOpen ? (
        <AddToDemarchePicker
          open={demarcheOpen}
          documentId={doc.id}
          documentTitle={doc.title}
          onClose={() => setDemarcheOpen(false)}
          onOpenDemarche={(demarcheId) =>
            router.push(`/demarches/${demarcheId}`)
          }
        />
      ) : null}
      {compareOpen ? (
        <ComparePicker
          open={compareOpen}
          excludeId={doc.id}
          onClose={() => setCompareOpen(false)}
          onConfirm={(otherIds, focus) => {
            setCompareOpen(false);
            router.push(comparisonHref(doc.id, otherIds, focus));
          }}
        />
      ) : null}
    </>
  );
}

export function DocumentLocationDialog({
  mode,
  doc,
  folders,
  onClose,
  onDone,
  embedded = false,
  submitLabel,
  pendingLabel,
  hint,
  title,
  cancelLabel,
  allowSamePlace = false,
  markCurrent = true,
  onPlaced,
}: {
  mode: Mode;
  doc: DocumentSummary;
  folders: FolderSummary[];
  onClose: () => void;
  onDone: () => void | Promise<void>;
  /** Dans une fenêtre déjà ouverte : le formulaire, sans seconde fenêtre. */
  embedded?: boolean;
  submitLabel?: string;
  pendingLabel?: string;
  hint?: string;
  title?: string;
  cancelLabel?: string;
  /** Autorise « Ranger ici » même si l’emplacement n’a pas changé (outils). */
  allowSamePlace?: boolean;
  /** « — actuel » sur l'emplacement du Document. Inutile à l'import, il vient d'arriver. */
  markCurrent?: boolean;
  /** Après un déplacement réussi, le chemin choisi (« Impôts / 2025 »). */
  onPlaced?: (place: string) => void;
}) {
  const toast = useToast();
  const [created, setCreated] = useState<FolderSummary[]>([]);
  const known = useMemo(() => [...folders, ...created], [folders, created]);
  const [target, setTarget] = useState<string | null>(doc.folderId);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [createMode, setCreateMode] = useState<FolderCreateMode | null>(null);
  const labels = copy[mode];
  const submit = submitLabel ?? labels.submit;
  const pendingText = pendingLabel ?? labels.pending;
  const hintText = hint ?? labels.hint;
  const dialogTitle = title ?? labels.title;
  const samePlace = mode === 'move' && target === doc.folderId;
  const pickerCreating = createMode != null;

  const handleCreateFolder = useCallback(
    async (name: string, parentId: string | null) => {
      setPending(true);
      setError(null);
      try {
        const folder = await createFolder({ name, parentId });
        setCreated((prev) => [...prev, folder]);
        setTarget(folder.id);
      } catch (err) {
        throw err instanceof Error
          ? err
          : new Error('Impossible de créer le dossier');
      } finally {
        setPending(false);
      }
    },
    [],
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (mode === 'move' && target === doc.folderId) {
      if (allowSamePlace) {
        await onDone();
        return;
      }
      onClose();
      return;
    }
    setPending(true);
    setError(null);
    try {
      if (mode === 'move') {
        await updateDocument(doc.id, { folderId: target });
      } else {
        await copyDocument(doc.id, { folderId: target });
      }
      const place = documentLocationLabel(known, target);
      tapHaptic();
      onPlaced?.(place);
      toast({
        message:
          mode === 'move' ? `Déplacé vers ${place}` : `Copié vers ${place}`,
      });
      onClose();
      await onDone();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur';
      setError(message);
      toast({ message });
    } finally {
      setPending(false);
    }
  }

  const actions = createMode ? (
    <>
      <button
        type="button"
        className={btnSecondary}
        onClick={createMode.exit}
        disabled={createMode.pending}
      >
        Retour
      </button>
      <button
        type="button"
        className={btnPrimary}
        disabled={!createMode.canSubmit || createMode.pending}
        onClick={createMode.submit}
      >
        {createMode.pending ? 'Création…' : 'Créer'}
      </button>
    </>
  ) : (
    <>
      <button type="button" className={btnSecondary} onClick={onClose}>
        {cancelLabel ?? 'Annuler'}
      </button>
      <button
        type="submit"
        form={embedded ? undefined : 'ordo-document-location'}
        className={btnPrimary}
        disabled={pending || (samePlace && !allowSamePlace)}
      >
        {pending ? pendingText : submit}
      </button>
    </>
  );

  const body = (
    <div className="flex flex-col gap-3">
      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
        {doc.title}
      </p>
      <FolderPicker
        folders={known}
        value={target}
        onChange={setTarget}
        currentId={doc.folderId}
        markCurrent={markCurrent && mode === 'move'}
        onCreateFolder={handleCreateFolder}
        createPending={pending && pickerCreating}
        onCreateModeChange={setCreateMode}
      />
      {pickerCreating ? null : (
        <p className="text-xs text-[var(--text-tertiary)]">{hintText}</p>
      )}
      {error ? (
        <p className="text-sm text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );

  if (embedded) {
    return (
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="min-h-0 flex-1 overflow-y-auto">{body}</div>
        <div className="mt-3 flex shrink-0 justify-end gap-2 border-t border-[var(--border-default)] pt-3">
          {actions}
        </div>
      </form>
    );
  }

  return (
    <Modal open title={dialogTitle} onClose={onClose} footer={actions}>
      <form id="ordo-document-location" onSubmit={(e) => void handleSubmit(e)}>
        {body}
      </form>
    </Modal>
  );
}
