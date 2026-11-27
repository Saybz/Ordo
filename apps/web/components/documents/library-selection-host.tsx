'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckSquare, X } from 'lucide-react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { LibraryBulkLocationDialog } from '@/components/documents/library-bulk-location-dialog';
import { LibrarySelectionDock } from '@/components/documents/library-selection-dock';
import { SendMailDialog } from '@/components/documents/send-mail-dialog';
import {
  useRefreshShellBadge,
  useTriggerPageRefresh,
} from '@/components/shell/app-shell';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast-provider';
import { useAuth } from '@/components/auth-provider';
import { deleteDocument } from '@/lib/api/documents';
import { restoreDocument } from '@/lib/api/corbeille';
import { listFolders } from '@/lib/api/folders';
import {
  downloadLibraryDocument,
  LIBRARY_BULK_DOWNLOAD_MAX,
} from '@/lib/library-bulk-download';
import { LIBRARY_SHARE_MAX, shareLibraryDocuments } from '@/lib/library-share';
import {
  useLibrarySelection,
  type LibrarySelection,
} from '@/lib/use-library-selection';
import { useCanShareFiles } from '@/lib/use-can-share-files';
import { useSendMailRequestHandler } from '@/lib/send-mail-request';
import { tapHaptic, warnHaptic } from '@/lib/haptic';

const btnSecondary =
  'rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]';

/**
 * Dock + dialogues bulk — monté une fois dans le layout.
 * Travaille sur `selectedDocs` du contexte (parcours bibliothèque entier).
 */
export function LibrarySelectionHost() {
  const selection = useLibrarySelection();
  const toast = useToast();
  const { user } = useAuth();
  const refreshBadge = useRefreshShellBadge();
  const triggerPageRefresh = useTriggerPageRefresh();
  const [pending, setPending] = useState(false);
  const [locationMode, setLocationMode] = useState<'move' | 'copy' | null>(
    null,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  /** null = fermé ; sinon docs à joindre (sélection ou fiche / ⋮). */
  const [sendDocs, setSendDocs] = useState<DocumentSummary[] | null>(null);
  const [folders, setFolders] = useState<FolderSummary[]>([]);

  const selectedDocs = selection.selectedDocs;
  const canSendMail = user?.role !== 'demo';
  const canShare = useCanShareFiles();

  const onSendMailRequest = useCallback((docs: DocumentSummary[]) => {
    setSendDocs(docs);
  }, []);
  useSendMailRequestHandler(onSendMailRequest);

  useEffect(() => {
    if (!selection.active) return;
    let cancelled = false;
    void listFolders()
      .then((flat) => {
        if (!cancelled) setFolders(flat);
      })
      .catch(() => {
        if (!cancelled) setFolders([]);
      });
    return () => {
      cancelled = true;
    };
  }, [selection.active]);

  async function onChanged() {
    refreshBadge();
    triggerPageRefresh();
  }

  async function onDownload() {
    if (selectedDocs.length === 0) return;
    if (selectedDocs.length > LIBRARY_BULK_DOWNLOAD_MAX) {
      toast({
        message: `Téléchargez au plus ${LIBRARY_BULK_DOWNLOAD_MAX} documents à la fois.`,
      });
      return;
    }
    setPending(true);
    let ok = 0;
    let fail = 0;
    try {
      for (const doc of selectedDocs) {
        try {
          await downloadLibraryDocument(doc);
          ok += 1;
          await new Promise((r) => setTimeout(r, 120));
        } catch {
          fail += 1;
        }
      }
      if (ok > 0) tapHaptic();
      if (fail > 0) {
        warnHaptic();
        toast({
          message: `${fail} téléchargement${fail > 1 ? 's' : ''} en échec.`,
        });
      } else {
        toast({
          message:
            ok === 1 ? '1 document téléchargé' : `${ok} documents téléchargés`,
        });
      }
    } finally {
      setPending(false);
    }
  }

  async function onShare() {
    if (selectedDocs.length === 0) return;
    if (selectedDocs.length > LIBRARY_SHARE_MAX) {
      toast({
        message: `Partagez au plus ${LIBRARY_SHARE_MAX} documents à la fois.`,
      });
      return;
    }
    setPending(true);
    try {
      const result = await shareLibraryDocuments(selectedDocs);
      if (result === 'shared') tapHaptic();
      else if (result === 'unsupported') {
        toast({
          message:
            'Partage indisponible sur cet appareil — utilisez Télécharger.',
        });
      }
    } catch (err) {
      warnHaptic();
      toast({
        message: err instanceof Error ? err.message : 'Partage impossible',
      });
    } finally {
      setPending(false);
    }
  }

  async function onConfirmDelete() {
    if (selectedDocs.length === 0) return;
    setPending(true);
    const snapshot = [...selectedDocs];
    let ok = 0;
    let fail = 0;
    const deletedIds: string[] = [];
    try {
      for (const doc of snapshot) {
        try {
          await deleteDocument(doc.id);
          deletedIds.push(doc.id);
          ok += 1;
        } catch {
          fail += 1;
        }
      }
      setConfirmDelete(false);
      if (ok > 0) {
        warnHaptic();
        selection.exit();
        toast({
          message:
            ok === 1
              ? `« ${snapshot[0]?.title} » mis en Corbeille`
              : `${ok} documents mis en Corbeille`,
          action: {
            label: 'Annuler',
            onSelect: async () => {
              try {
                for (const id of deletedIds) {
                  await restoreDocument(id);
                }
                tapHaptic();
                toast({
                  message:
                    deletedIds.length === 1
                      ? 'Document restauré'
                      : `${deletedIds.length} documents restaurés`,
                });
                await onChanged();
              } catch (err) {
                toast({
                  message:
                    err instanceof Error
                      ? err.message
                      : 'Restauration impossible',
                });
              }
            },
          },
        });
        await onChanged();
      }
      if (fail > 0) {
        toast({
          message: `${fail} suppression${fail > 1 ? 's' : ''} en échec.`,
        });
      }
    } finally {
      setPending(false);
    }
  }

  // Toujours monté : Envoyer depuis le ⋮ (hors mode sélection) doit pouvoir
  // ouvrir SendMailDialog. Le dock bulk seulement si sélection active.
  return (
    <>
      {selection.active ? (
        <>
          <LibrarySelectionDock
            count={selectedDocs.length}
            pending={pending}
            onExit={selection.exit}
            onMove={() => setLocationMode('move')}
            onCopy={() => setLocationMode('copy')}
            onSend={
              canSendMail ? () => setSendDocs([...selectedDocs]) : undefined
            }
            onShare={canShare ? () => void onShare() : undefined}
            onDownload={() => void onDownload()}
            onDelete={() => setConfirmDelete(true)}
          />
          {locationMode ? (
            <LibraryBulkLocationDialog
              mode={locationMode}
              docs={selectedDocs}
              folders={folders}
              onClose={() => setLocationMode(null)}
              onDone={async () => {
                setLocationMode(null);
                selection.exit();
                await onChanged();
              }}
            />
          ) : null}
          {confirmDelete ? (
            <Modal
              open
              title={
                selectedDocs.length === 1
                  ? 'Supprimer le document'
                  : `Supprimer ${selectedDocs.length} documents`
              }
              onClose={() => setConfirmDelete(false)}
              footer={
                <>
                  <button
                    type="button"
                    className={btnSecondary}
                    onClick={() => setConfirmDelete(false)}
                    disabled={pending}
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    className="rounded-xl bg-[var(--status-error)] px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
                    disabled={pending}
                    onClick={() => void onConfirmDelete()}
                  >
                    {pending ? 'Suppression…' : 'Mettre à la corbeille'}
                  </button>
                </>
              }
            >
              <p className="text-sm text-[var(--text-secondary)]">
                {selectedDocs.length === 1 ? (
                  <>
                    <strong className="text-[var(--text-primary)]">
                      {selectedDocs[0]?.title}
                    </strong>{' '}
                    part en Corbeille. Restaurable 30 jours.
                  </>
                ) : (
                  <>
                    {selectedDocs.length} documents partent en Corbeille.
                    Restaurables 30 jours.
                  </>
                )}
              </p>
            </Modal>
          ) : null}
        </>
      ) : null}
      {sendDocs ? (
        <SendMailDialog
          docs={sendDocs}
          onClose={() => setSendDocs(null)}
          onDone={() => {
            setSendDocs(null);
            if (selection.active) selection.exit();
          }}
        />
      ) : null}
    </>
  );
}

/** Bouton barre : Sélectionner / Annuler. */
export function LibrarySelectionToggle({
  selection,
}: {
  selection: LibrarySelection;
}) {
  if (selection.active) {
    return (
      <button
        type="button"
        onClick={selection.exit}
        aria-label="Annuler la sélection"
        title="Annuler la sélection"
        className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)]"
      >
        <X className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        <span className="hidden sm:inline">Annuler</span>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => selection.enter()}
      aria-label="Sélectionner des documents"
      title="Sélectionner"
      className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)]"
    >
      <CheckSquare className="h-4 w-4" strokeWidth={1.75} aria-hidden />
      <span className="hidden sm:inline">Sélectionner</span>
    </button>
  );
}
