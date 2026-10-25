'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { DocumentDetail, FolderSummary } from '@ordo/shared-types';
import { DocumentLocationDialog } from '@/components/documents/document-row-actions';
import { RangementBand } from '@/components/documents/rangement-band';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast-provider';
import {
  ecarterRangement,
  getDocument,
  rangerDocument,
} from '@/lib/api/documents';
import { listFolders } from '@/lib/api/folders';
import { tapHaptic } from '@/lib/haptic';
import { noticeReason } from '@/lib/rangement-copy';

const WAIT_MS = 60_000;

const btnSecondary =
  'inline-flex h-10 cursor-pointer items-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]';

/** Attend la proposition, puis laisse ranger, choisir ailleurs, ou laisser à la racine. */
export function ImportRangementDialog({
  documentId,
  onClose,
}: {
  documentId: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [doc, setDoc] = useState<DocumentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setTimedOut(true), WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [documentId]);

  useEffect(() => {
    let stopped = false;
    let timer = 0;

    async function tick() {
      try {
        const fresh = await getDocument(documentId);
        if (stopped) return;
        setDoc(fresh);
        if (fresh.readingStatus === 'en_analyse') {
          timer = window.setTimeout(() => void tick(), 2000);
        }
      } catch (err) {
        if (stopped) return;
        setError(err instanceof Error ? err.message : 'Erreur');
      }
    }

    void tick();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [documentId]);

  function confirmPlaced(place: string) {
    toast({
      message: `Rangé dans ${place}`,
      action: {
        label: 'Ouvrir',
        onSelect: () => router.push(`/documents/${documentId}`),
      },
    });
  }

  async function onAccept() {
    if (pending || !doc?.rangement) return;
    const place = doc.rangement.path.join(' / ');
    setPending(true);
    setError(null);
    try {
      await rangerDocument(documentId);
      tapHaptic();
      confirmPlaced(place);
      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Impossible de ranger';
      setError(message);
      toast({ message });
      setPending(false);
    }
  }

  async function onDismiss() {
    if (pending || !doc?.rangement) {
      onClose();
      return;
    }
    setPending(true);
    setError(null);
    try {
      await ecarterRangement(documentId);
      tapHaptic();
      onClose();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Impossible de le laisser dans Mes documents';
      setError(message);
      toast({ message });
      setPending(false);
    }
  }

  async function onChoose() {
    setError(null);
    try {
      setFolders(await listFolders());
      setChoosing(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de lister les dossiers',
      );
    }
  }

  const waiting = !doc || doc.readingStatus === 'en_analyse';
  const proposed = doc?.rangement ?? null;
  const reason = noticeReason(doc?.notice);

  return (
    <Modal open title="Ranger ce document" onClose={onClose}>
      {choosing && doc ? (
        <DocumentLocationDialog
          mode="move"
          doc={doc}
          folders={folders}
          embedded
          markCurrent={false}
          submitLabel="Ranger ici"
          pendingLabel="Rangement…"
          hint="Le document sera rangé uniquement ici."
          onClose={() => setChoosing(false)}
          onPlaced={confirmPlaced}
          onDone={onClose}
        />
      ) : (
        <>
          <p className="truncate text-sm font-medium text-[var(--text-primary)]">
            {doc?.title ?? 'Import…'}
          </p>
          {waiting ? (
            <div className="mt-3">
              {timedOut ? (
                <>
                  <p className="text-sm text-[var(--text-secondary)]">
                    La lecture prend plus de temps. La proposition apparaîtra
                    sur le document.
                  </p>
                  <button
                    type="button"
                    className={`${btnSecondary} mt-3`}
                    onClick={onClose}
                  >
                    Fermer
                  </button>
                </>
              ) : (
                <>
                  <p className="text-sm text-[var(--text-secondary)]">
                    Ordo lit le document pour proposer un dossier.
                  </p>
                  <p className="mt-2 text-xs text-[var(--text-tertiary)]">
                    Vous pouvez fermer : la proposition restera sur le document.
                  </p>
                </>
              )}
              {error ? (
                <p
                  className="mt-2 text-xs text-[var(--status-error)]"
                  role="alert"
                >
                  {error}
                </p>
              ) : null}
            </div>
          ) : proposed ? (
            <div className="mt-3 space-y-3">
              {reason ? (
                <p className="text-sm text-[var(--text-secondary)]">{reason}</p>
              ) : null}
              <RangementBand
                rangement={proposed}
                pending={pending}
                error={error}
                onAccept={() => void onAccept()}
                onChoose={() => void onChoose()}
                onDismiss={() => void onDismiss()}
              />
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              <p className="text-sm text-[var(--text-secondary)]">
                {doc?.readingStatus === 'illisible'
                  ? 'Ordo n’a pas pu lire ce document. Il reste dans Mes documents.'
                  : 'Ordo n’a pas proposé de dossier. Il reste dans Mes documents.'}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={btnSecondary}
                  onClick={() => void onChoose()}
                >
                  Choisir un dossier…
                </button>
                <button
                  type="button"
                  className={btnSecondary}
                  onClick={onClose}
                >
                  Laisser dans Mes documents
                </button>
              </div>
              {error ? (
                <p className="text-xs text-[var(--status-error)]" role="alert">
                  {error}
                </p>
              ) : null}
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
