'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  Copy,
  Download,
  Flag,
  FolderInput,
  GitCompare,
  Pencil,
  Star,
  Trash2,
} from 'lucide-react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { AddToDemarchePicker } from '@/components/demarches/add-to-demarche-picker';
import { ComparePicker } from '@/components/documents/compare-picker';
import { DeleteDocumentDialog } from '@/components/documents/delete-document-dialog';
import { Modal } from '@/components/ui/modal';
import { RowMenu } from '@/components/ui/row-menu';
import { useToast } from '@/components/ui/toast-provider';
import { copyDocument, updateDocument } from '@/lib/api/documents';
import { createFolder } from '@/lib/api/folders';
import { buildFolderPathOptions } from '@/lib/folders-tree';
import { tapHaptic } from '@/lib/haptic';

type Mode = 'move' | 'copy';

const ROOT_VALUE = '';

const menuIconClass = 'h-4 w-4 shrink-0';

const inputClass =
  'w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-4 py-2.5 text-sm outline-none focus:border-[var(--text-brand)]';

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
    hint: 'Le document quitte son emplacement actuel.',
  },
  copy: {
    title: 'Copier le document',
    submit: 'Copier',
    pending: 'Copie…',
    hint: 'Crée un document distinct, sans favori ni alertes. L’original ne change pas.',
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
  const [mode, setMode] = useState<Mode | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [demarcheOpen, setDemarcheOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const isDetail = variant === 'detail';
  const canCompare = isDetail && doc.readingStatus === 'pret';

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
          onPick={(otherId) => {
            setCompareOpen(false);
            router.push(
              `/documents/${doc.id}/comparer?avec=${encodeURIComponent(otherId)}`,
            );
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
  /** « — actuel » sur l'emplacement du Document. Inutile à l'import, il vient d'arriver. */
  markCurrent?: boolean;
  /** Après un déplacement réussi, le chemin choisi (« Impôts / 2025 »). */
  onPlaced?: (place: string) => void;
}) {
  const toast = useToast();
  const [created, setCreated] = useState<FolderSummary[]>([]);
  const known = useMemo(() => [...folders, ...created], [folders, created]);
  const options = useMemo(() => buildFolderPathOptions(known), [known]);
  const [target, setTarget] = useState<string>(doc.folderId ?? ROOT_VALUE);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newParent, setNewParent] = useState(ROOT_VALUE);
  const labels = copy[mode];
  const current = doc.folderId ?? ROOT_VALUE;
  const submit = submitLabel ?? labels.submit;
  const pendingText = pendingLabel ?? labels.pending;
  const hintText = hint ?? labels.hint;
  const samePlace = mode === 'move' && target === current;

  async function handleCreate() {
    const name = newName.trim();
    if (!name) return;
    setPending(true);
    setError(null);
    try {
      const folder = await createFolder({
        name,
        parentId: newParent === ROOT_VALUE ? null : newParent,
      });
      setCreated((prev) => [...prev, folder]);
      setTarget(folder.id);
      setCreating(false);
      setNewName('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Impossible de créer le dossier',
      );
    } finally {
      setPending(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const folderId = target === ROOT_VALUE ? null : target;
    if (mode === 'move' && target === current) {
      onClose();
      return;
    }
    setPending(true);
    setError(null);
    try {
      if (mode === 'move') {
        await updateDocument(doc.id, { folderId });
      } else {
        await copyDocument(doc.id, { folderId });
      }
      const place =
        target === ROOT_VALUE
          ? 'Mes documents'
          : (options.find((option) => option.id === target)?.label ??
            'ce dossier');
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

  const form = (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
        {doc.title}
      </p>
      <label className="block text-sm text-[var(--text-secondary)]">
        Vers
        <select
          className={`${inputClass} mt-1.5`}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          autoFocus
        >
          <option value={ROOT_VALUE}>
            Mes documents (racine)
            {markCurrent && mode === 'move' && current === ROOT_VALUE
              ? ' — actuel'
              : ''}
          </option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
              {markCurrent && mode === 'move' && current === o.id
                ? ' — actuel'
                : ''}
            </option>
          ))}
        </select>
      </label>
      {creating ? (
        <div className="space-y-2 rounded-xl border border-[var(--border-default)] p-3">
          <label className="block text-sm text-[var(--text-secondary)]">
            Nom du dossier
            <input
              className={`${inputClass} mt-1.5`}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              maxLength={200}
              autoFocus
            />
          </label>
          <label className="block text-sm text-[var(--text-secondary)]">
            Dans
            <select
              className={`${inputClass} mt-1.5`}
              value={newParent}
              onChange={(e) => setNewParent(e.target.value)}
            >
              <option value={ROOT_VALUE}>Mes documents (racine)</option>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className={`${btnSecondary} cursor-pointer`}
              onClick={() => setCreating(false)}
            >
              Annuler
            </button>
            <button
              type="button"
              className={`${btnPrimary} cursor-pointer`}
              disabled={pending || newName.trim().length === 0}
              onClick={() => void handleCreate()}
            >
              Créer
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="cursor-pointer text-sm text-[var(--text-brand)]"
          onClick={() => setCreating(true)}
        >
          Nouveau dossier
        </button>
      )}
      <p className="text-xs text-[var(--text-tertiary)]">{hintText}</p>
      {error ? (
        <p className="text-sm text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className={btnSecondary} onClick={onClose}>
          Annuler
        </button>
        <button
          type="submit"
          className={btnPrimary}
          disabled={pending || samePlace}
        >
          {pending ? pendingText : submit}
        </button>
      </div>
    </form>
  );

  if (embedded) return form;
  return (
    <Modal open title={labels.title} onClose={onClose}>
      {form}
    </Modal>
  );
}
