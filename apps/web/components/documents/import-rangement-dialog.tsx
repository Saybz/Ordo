'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { DocumentDetail, FolderSummary } from '@ordo/shared-types';
import { OrdoMark } from '@/components/brand/ordo-mark';
import { DocumentLocationDialog } from '@/components/documents/document-row-actions';
import { RangementBand } from '@/components/documents/rangement-band';
import { Modal } from '@/components/ui/modal';
import { OrdoLoader } from '@/components/ui/ordo-loader';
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
const POLL_MS = 2_000;

const btnSecondary =
  'inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]';

function shouldKeepPolling(
  fresh: DocumentDetail,
  timedOut: boolean,
): boolean {
  if (fresh.rangement) return false;
  if (fresh.readingStatus === 'illisible') return false;
  if (fresh.readingStatus === 'en_analyse') return true;
  // Prêt sans proposition : laisse le temps à une pose tardive, jusqu’au timeout.
  return fresh.readingStatus === 'pret' && !timedOut;
}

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
  const timedOutRef = useRef(false);
  /** Toast « Rangé dans… » déjà montré : pas de second bandeau à la fermeture. */
  const settledRef = useRef(false);
  /** Évite un double toast si le `<dialog>` renvoie `onClose` après démontage. */
  const closedRef = useRef(false);

  useEffect(() => {
    timedOutRef.current = timedOut;
  }, [timedOut]);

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
        if (shouldKeepPolling(fresh, timedOutRef.current)) {
          timer = window.setTimeout(() => void tick(), POLL_MS);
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
    settledRef.current = true;
    toast({
      message: `Rangé dans ${place}`,
      action: {
        label: 'Ouvrir',
        onSelect: () => router.push(`/documents/${documentId}`),
      },
    });
  }

  /** Fermeture pendant l’attente : confirme l’ajout à la racine + Ouvrir. */
  function handleClose() {
    if (closedRef.current) return;
    closedRef.current = true;
    if (
      !settledRef.current &&
      (!doc ||
        doc.readingStatus === 'en_analyse' ||
        (doc.readingStatus === 'pret' && !doc.rangement && !timedOut))
    ) {
      const title = doc?.title?.trim() || 'Document';
      toast({
        message: `« ${title} » ajouté dans Mes documents`,
        action: {
          label: 'Ouvrir',
          onSelect: () => router.push(`/documents/${documentId}`),
        },
      });
    }
    onClose();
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

  const proposed = doc?.rangement ?? null;
  const reason = noticeReason(doc?.notice);
  const waiting =
    !doc ||
    doc.readingStatus === 'en_analyse' ||
    (doc.readingStatus === 'pret' && !proposed && !timedOut);

  return (
    <Modal open title="Ranger ce document" onClose={handleClose}>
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
      ) : waiting ? (
        <div className="flex flex-col items-center px-1 py-2 text-center">
          {timedOut ? (
            <>
              <OrdoMark
                size={56}
                className="text-[var(--action-primary)] opacity-40"
              />
              <h3 className="mt-5 text-base font-semibold text-[var(--text-primary)]">
                La lecture prend plus de temps
              </h3>
              <p className="mt-2 max-w-[22rem] text-sm leading-relaxed text-[var(--text-secondary)]">
                La proposition apparaîtra sur le document quand elle sera
                prête.
              </p>
              {doc?.title ? (
                <p
                  className="mt-3 max-w-full truncate text-xs text-[var(--text-tertiary)]"
                  title={doc.title}
                >
                  {doc.title}
                </p>
              ) : null}
              <button
                type="button"
                className={`${btnSecondary} mt-5 w-full sm:w-auto sm:min-w-[8rem]`}
                onClick={handleClose}
              >
                Fermer
              </button>
            </>
          ) : (
            <>
              <OrdoLoader size="lg" label="Ordo lit ce document" />
              <h3 className="mt-5 text-base font-semibold text-[var(--text-primary)]">
                Ordo lit ce document
              </h3>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                pour proposer un dossier
              </p>
              {doc?.title ? (
                <p
                  className="mt-3 max-w-full truncate text-xs text-[var(--text-tertiary)]"
                  title={doc.title}
                >
                  {doc.title}
                </p>
              ) : (
                <p className="mt-3 text-xs text-[var(--text-tertiary)]">
                  Import…
                </p>
              )}
              <p className="mt-4 max-w-[22rem] text-xs leading-relaxed text-[var(--text-tertiary)]">
                Vous pouvez fermer : la proposition restera sur le document.
              </p>
              <button
                type="button"
                className={`${btnSecondary} mt-5 w-full sm:w-auto sm:min-w-[8rem]`}
                onClick={handleClose}
              >
                Fermer
              </button>
            </>
          )}
          {error ? (
            <p className="mt-3 text-xs text-[var(--status-error)]" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      ) : proposed ? (
        <div className="space-y-3">
          <p
            className="truncate text-sm font-medium text-[var(--text-primary)]"
            title={doc?.title}
          >
            {doc?.title}
          </p>
          {reason ? (
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {reason}
            </p>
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
        <div className="space-y-3">
          <p
            className="truncate text-sm font-medium text-[var(--text-primary)]"
            title={doc?.title}
          >
            {doc?.title}
          </p>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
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
            <button type="button" className={btnSecondary} onClick={onClose}>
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
    </Modal>
  );
}
