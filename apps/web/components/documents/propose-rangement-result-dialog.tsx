'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { DocumentLocationDialog } from '@/components/documents/document-row-actions';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast-provider';
import { rangerDocument } from '@/lib/api/documents';
import { listFolders } from '@/lib/api/folders';
import { withReturnTo } from '@/lib/nav-return';
import {
  proposalPathLabel,
  type ProposeResultProposed,
  type ProposeRangementResult,
} from '@/lib/propose-rangement-result';

const btnPrimary =
  'inline-flex h-10 cursor-pointer items-center justify-center rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60';

const btnSecondary =
  'inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60';

const btnRow =
  'inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[var(--action-primary)] px-3 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60';

const btnRowSecondary =
  'inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60';

function dialogTitle(proposedCount: number, failedCount: number): string {
  if (proposedCount > 0 && failedCount === 0) {
    return proposedCount === 1 ? 'Dossier proposé' : 'Dossiers proposés';
  }
  if (proposedCount === 0 && failedCount > 0) {
    return failedCount === 1
      ? 'Proposition impossible'
      : 'Propositions impossibles';
  }
  if (proposedCount === 0 && failedCount === 0) {
    return 'Dossiers rangés';
  }
  return 'Proposition partielle';
}

/** Stub minimal pour le sélecteur d’emplacement (id / titre / racine). */
function asRootDoc(item: ProposeResultProposed): DocumentSummary {
  return {
    id: item.id,
    title: item.title,
    folderId: null,
  } as DocumentSummary;
}

/** Bilan après le rattrapage « Proposer un dossier » — accepter dès la liste. */
export function ProposeRangementResultDialog({
  result,
  onClose,
  onAccepted,
}: {
  result: ProposeRangementResult;
  onClose: () => void;
  /** Après un ou plusieurs accept : rafraîchir la bibliothèque. */
  onAccepted?: () => void | Promise<void>;
}) {
  const toast = useToast();
  const [proposed, setProposed] = useState(result.proposed);
  const [failed] = useState(result.failed);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);
  const [rowError, setRowError] = useState<Record<string, string>>({});
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [choosing, setChoosing] = useState<ProposeResultProposed | null>(null);

  const hasProposed = proposed.length > 0;
  const accepting = busyAll || busyId != null;

  async function acceptOne(item: ProposeResultProposed): Promise<boolean> {
    setRowError((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
    try {
      await rangerDocument(item.id);
      return true;
    } catch (err) {
      setRowError((prev) => ({
        ...prev,
        [item.id]:
          err instanceof Error ? err.message : 'Rangement impossible',
      }));
      return false;
    }
  }

  async function onAcceptRow(item: ProposeResultProposed) {
    if (accepting) return;
    setBusyId(item.id);
    const ok = await acceptOne(item);
    setBusyId(null);
    if (!ok) return;

    const place = proposalPathLabel(item.path, item.nouveau);
    toast({ message: `Rangé dans ${place}` });
    const remaining = proposed.filter((p) => p.id !== item.id).length;
    setProposed((prev) => prev.filter((p) => p.id !== item.id));
    await onAccepted?.();
    if (remaining === 0 && failed.length === 0) {
      onClose();
    }
  }

  async function onAcceptAll() {
    if (accepting || proposed.length === 0) return;
    setBusyAll(true);
    const queue = [...proposed];
    let okCount = 0;
    for (const item of queue) {
      setBusyId(item.id);
      if (await acceptOne(item)) {
        okCount += 1;
        setProposed((prev) => prev.filter((p) => p.id !== item.id));
      }
    }
    setBusyId(null);
    setBusyAll(false);
    if (okCount > 0) {
      await onAccepted?.();
      toast({
        message:
          okCount === 1
            ? '1 document rangé'
            : `${okCount} documents rangés`,
      });
    }
    if (okCount === queue.length) {
      onClose();
    }
  }

  async function onChooseOther(item: ProposeResultProposed) {
    if (accepting) return;
    try {
      setFolders(await listFolders());
      setChoosing(item);
    } catch (err) {
      setRowError((prev) => ({
        ...prev,
        [item.id]:
          err instanceof Error
            ? err.message
            : 'Impossible de lister les dossiers',
      }));
    }
  }

  return (
    <Modal
      open
      title={
        choosing
          ? 'Choisir un dossier'
          : dialogTitle(proposed.length, failed.length)
      }
      onClose={() => {
        if (choosing) {
          setChoosing(null);
          return;
        }
        onClose();
      }}
    >
      {choosing ? (
        <DocumentLocationDialog
          mode="move"
          doc={asRootDoc(choosing)}
          folders={folders}
          embedded
          markCurrent={false}
          submitLabel="Ranger ici"
          pendingLabel="Rangement…"
          hint="Parcourez les dossiers, puis rangez ici. La proposition Ordo est écartée."
          onClose={() => setChoosing(null)}
          onDone={async () => {
            const id = choosing.id;
            setChoosing(null);
            const remaining = proposed.filter((p) => p.id !== id).length;
            setProposed((prev) => prev.filter((p) => p.id !== id));
            await onAccepted?.();
            if (remaining === 0 && failed.length === 0) {
              onClose();
            }
          }}
        />
      ) : (
        <div className="space-y-4">
          {hasProposed ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Ordo a proposé un dossier. Rien n&apos;est déplacé tant que vous
              n&apos;acceptez pas.
            </p>
          ) : failed.length > 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Ordo n&apos;a pas pu proposer de dossier pour{' '}
              {failed.length === 1
                ? 'ce document'
                : `ces ${failed.length} documents`}
              . Ouvrez-le pour choisir un dossier.
            </p>
          ) : (
            <p className="text-sm text-[var(--text-secondary)]">
              Tous les dossiers proposés ont été acceptés.
            </p>
          )}

          {hasProposed ? (
            <section className="space-y-2">
              <h3 className="text-xs font-semibold tracking-wide text-[var(--text-tertiary)] uppercase">
                Proposés
              </h3>
              <ul className="divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border border-[var(--border-default)]">
                {proposed.map((item) => (
                  <li key={item.id} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          {item.title}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {proposalPathLabel(item.path, item.nouveau)}
                        </p>
                        {rowError[item.id] ? (
                          <p
                            className="mt-1 text-xs text-[var(--status-error)]"
                            role="alert"
                          >
                            {rowError[item.id]}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                        <Link
                          href={withReturnTo(
                            `/documents/${item.id}`,
                            '/a-ranger',
                          )}
                          className="text-sm font-medium text-[var(--text-secondary)] underline-offset-2 hover:text-[var(--text-primary)] hover:underline"
                        >
                          Voir
                        </Link>
                        <button
                          type="button"
                          disabled={accepting}
                          onClick={() => void onChooseOther(item)}
                          className={btnRowSecondary}
                        >
                          Autre…
                        </button>
                        <button
                          type="button"
                          disabled={accepting}
                          onClick={() => void onAcceptRow(item)}
                          className={btnRow}
                        >
                          {busyId === item.id ? '…' : 'Ranger'}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {failed.length > 0 ? (
            <section className="space-y-2">
              <h3 className="text-xs font-semibold tracking-wide text-[var(--text-tertiary)] uppercase">
                Sans proposition
              </h3>
              <ul className="divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border border-[var(--border-default)]">
                {failed.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <span className="min-w-0 truncate text-sm font-medium text-[var(--text-primary)]">
                      {item.title}
                    </span>
                    <Link
                      href={withReturnTo(
                        `/documents/${item.id}`,
                        '/a-ranger',
                      )}
                      onClick={onClose}
                      className="shrink-0 text-sm font-medium text-[var(--action-primary)] hover:underline"
                    >
                      Ouvrir
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={busyAll}
              className={btnSecondary}
            >
              Fermer
            </button>
            {hasProposed ? (
              <button
                type="button"
                disabled={accepting}
                onClick={() => void onAcceptAll()}
                className={btnPrimary}
              >
                {busyAll
                  ? 'Rangement…'
                  : proposed.length === 1
                    ? 'Tout ranger'
                    : `Tout ranger · ${proposed.length}`}
              </button>
            ) : failed.length === 1 ? (
              <Link
                href={withReturnTo(
                  `/documents/${failed[0]!.id}`,
                  '/a-ranger',
                )}
                onClick={onClose}
                className={btnPrimary}
              >
                Ouvrir
              </Link>
            ) : null}
          </div>
        </div>
      )}
    </Modal>
  );
}
