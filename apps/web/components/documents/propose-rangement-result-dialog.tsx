'use client';

import Link from 'next/link';
import { Modal } from '@/components/ui/modal';
import {
  proposalPathLabel,
  type ProposeRangementResult,
} from '@/lib/propose-rangement-result';

const btnPrimary =
  'inline-flex h-10 cursor-pointer items-center justify-center rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)]';

const btnSecondary =
  'inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]';

function dialogTitle(result: ProposeRangementResult): string {
  const { proposed, failed } = result;
  if (proposed.length > 0 && failed.length === 0) {
    return proposed.length === 1 ? 'Dossier proposé' : 'Dossiers proposés';
  }
  if (proposed.length === 0 && failed.length > 0) {
    return failed.length === 1
      ? 'Proposition impossible'
      : 'Propositions impossibles';
  }
  return 'Proposition partielle';
}

/** Bilan après le rattrapage « Proposer un dossier ». */
export function ProposeRangementResultDialog({
  result,
  onClose,
}: {
  result: ProposeRangementResult;
  onClose: () => void;
}) {
  const { proposed, failed } = result;
  const hasProposed = proposed.length > 0;

  return (
    <Modal open title={dialogTitle(result)} onClose={onClose}>
      <div className="space-y-4">
        {hasProposed ? (
          <p className="text-sm text-[var(--text-secondary)]">
            Ordo a proposé un dossier. Rien n&apos;est déplacé tant que vous
            n&apos;acceptez pas.
          </p>
        ) : (
          <p className="text-sm text-[var(--text-secondary)]">
            Ordo n&apos;a pas pu proposer de dossier pour{' '}
            {failed.length === 1
              ? 'ce document'
              : `ces ${failed.length} documents`}
            . Vous pouvez l&apos;ouvrir pour ranger à la main.
          </p>
        )}

        {hasProposed ? (
          <section className="space-y-2">
            <h3 className="text-xs font-semibold tracking-wide text-[var(--text-tertiary)] uppercase">
              Proposés
            </h3>
            <ul className="divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border border-[var(--border-default)]">
              {proposed.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/documents/${item.id}`}
                    onClick={onClose}
                    className="flex flex-col gap-0.5 px-4 py-3 hover:bg-[var(--background-subtle)]"
                  >
                    <span className="text-sm font-medium text-[var(--text-primary)]">
                      {item.title}
                    </span>
                    <span className="text-xs text-[var(--text-secondary)]">
                      {proposalPathLabel(item.path, item.nouveau)}
                    </span>
                  </Link>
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
                    href={`/documents/${item.id}`}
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
          <button type="button" onClick={onClose} className={btnSecondary}>
            Fermer
          </button>
          {hasProposed ? (
            <Link href="/a-ranger" onClick={onClose} className={btnPrimary}>
              Voir À ranger
            </Link>
          ) : failed.length === 1 ? (
            <Link
              href={`/documents/${failed[0]!.id}`}
              onClick={onClose}
              className={btnPrimary}
            >
              Ouvrir
            </Link>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
