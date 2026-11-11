'use client';

import { useState } from 'react';
import type { AskActionCandidate, AskProposeAction } from '@ordo/shared-types';
import { OrdoMark } from '@/components/brand/ordo-mark';
import { useToast } from '@/components/ui/toast-provider';
import { confirmAsk } from '@/lib/api/ask';

type ActionProposalCardProps = {
  proposal: AskProposeAction;
  onDone: (href: string, message: string) => void;
  onCancel: () => void;
};

/**
 * Carte claire : résumé de l’action, choix si besoin, Confirmer / Annuler.
 * Aucun effet tant que l’utilisateur n’a pas confirmé.
 */
export function ActionProposalCard({
  proposal,
  onDone,
  onCancel,
}: ActionProposalCardProps) {
  const toast = useToast();
  const needsDemarchePick =
    proposal.action === 'ajouter_a_demarche' &&
    proposal.status === 'needs_pick';
  const needsDocPick = proposal.status === 'needs_pick' && !needsDemarchePick;

  const [pickedId, setPickedId] = useState<string | null>(
    proposal.target?.documentId ?? null,
  );
  const [pickedDemarcheId, setPickedDemarcheId] = useState<string | null>(
    proposal.demarcheId ?? null,
  );
  const [demarcheName, setDemarcheName] = useState(proposal.demarcheName ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canConfirm =
    !busy &&
    (proposal.action === 'creer_demarche'
      ? demarcheName.trim().length > 0
      : needsDemarchePick
        ? pickedDemarcheId != null
        : needsDocPick
          ? pickedId != null
          : true);

  const confirmLabel =
    proposal.action === 'comparer'
      ? 'Comparer'
      : proposal.action === 'ajouter_a_demarche'
        ? 'Ajouter'
        : 'Créer la démarche';

  async function onConfirm() {
    if (!canConfirm) return;
    setBusy(true);
    setError(null);
    try {
      const done = await confirmAsk({
        proposalId: proposal.proposalId,
        ...(pickedId && needsDocPick ? { chosenDocumentId: pickedId } : {}),
        ...(pickedDemarcheId && needsDemarchePick
          ? { chosenDemarcheId: pickedDemarcheId }
          : {}),
        ...(proposal.action === 'creer_demarche'
          ? { demarcheName: demarcheName.trim() }
          : {}),
      });
      onDone(done.href, done.message);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Impossible de confirmer. Relancez la demande.';
      setError(message);
      toast({ message });
      setBusy(false);
    }
  }

  return (
    <section
      aria-label="Action proposée"
      className="rounded-2xl border border-[var(--ai-border)]/40 bg-[var(--ai-subtle)] px-5 py-4"
    >
      <p className="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wide text-[var(--ai-default)] uppercase">
        <OrdoMark size={14} className="text-[var(--ai-default)]" />
        Action proposée
      </p>
      <p className="text-sm leading-relaxed text-[var(--text-primary)]">
        {proposal.summary}
      </p>

      {proposal.action === 'creer_demarche' ? (
        <label className="mt-4 block text-sm text-[var(--text-secondary)]">
          Nom de la démarche
          <input
            value={demarcheName}
            onChange={(e) => setDemarcheName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--text-brand)]"
          />
        </label>
      ) : null}

      {proposal.documents && proposal.documents.length > 0 ? (
        <ul className="mt-3 space-y-1 text-sm text-[var(--text-secondary)]">
          {proposal.documents.map((doc) => (
            <li key={doc.documentId}>
              Document lié : <DocLabel candidate={doc} />
            </li>
          ))}
        </ul>
      ) : null}

      {needsDocPick && proposal.candidates ? (
        <fieldset className="mt-4">
          <legend className="mb-2 text-sm font-medium text-[var(--text-secondary)]">
            Choisissez un document
          </legend>
          <ul className="flex max-h-56 flex-col gap-1 overflow-auto">
            {proposal.candidates.map((candidate) => {
              const selected = pickedId === candidate.documentId;
              return (
                <li key={candidate.documentId}>
                  <button
                    type="button"
                    onClick={() => setPickedId(candidate.documentId)}
                    aria-pressed={selected}
                    className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
                      selected
                        ? 'border-[var(--action-primary)] bg-[var(--background-elevated)]'
                        : 'border-[var(--border-default)] bg-[var(--background-elevated)] hover:bg-[var(--background-subtle)]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 h-4 w-4 shrink-0 rounded-full border ${
                        selected
                          ? 'border-[var(--action-primary)] bg-[var(--action-primary)]'
                          : 'border-[var(--border-default)]'
                      }`}
                      aria-hidden
                    />
                    <span>
                      <span className="font-medium text-[var(--text-primary)]">
                        {candidate.title}
                      </span>
                      {candidate.location ? (
                        <span className="mt-0.5 block text-xs text-[var(--text-tertiary)]">
                          {candidate.location}
                        </span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </fieldset>
      ) : null}

      {needsDemarchePick && proposal.demarcheCandidates ? (
        <fieldset className="mt-4">
          <legend className="mb-2 text-sm font-medium text-[var(--text-secondary)]">
            Choisissez une démarche
          </legend>
          <ul className="flex max-h-56 flex-col gap-1 overflow-auto">
            {proposal.demarcheCandidates.map((candidate) => {
              const selected = pickedDemarcheId === candidate.demarcheId;
              return (
                <li key={candidate.demarcheId}>
                  <button
                    type="button"
                    onClick={() => setPickedDemarcheId(candidate.demarcheId)}
                    aria-pressed={selected}
                    className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
                      selected
                        ? 'border-[var(--action-primary)] bg-[var(--background-elevated)]'
                        : 'border-[var(--border-default)] bg-[var(--background-elevated)] hover:bg-[var(--background-subtle)]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 h-4 w-4 shrink-0 rounded-full border ${
                        selected
                          ? 'border-[var(--action-primary)] bg-[var(--action-primary)]'
                          : 'border-[var(--border-default)]'
                      }`}
                      aria-hidden
                    />
                    <span className="font-medium text-[var(--text-primary)]">
                      {candidate.name}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </fieldset>
      ) : null}

      {proposal.status === 'ready' &&
      proposal.action === 'comparer' &&
      proposal.anchor &&
      proposal.target ? (
        <p className="mt-3 text-xs text-[var(--text-tertiary)]">
          <DocLabel candidate={proposal.anchor} />
          {' → '}
          <DocLabel candidate={proposal.target} />
        </p>
      ) : null}

      {error ? (
        <p className="mt-3 text-sm text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!canConfirm}
          onClick={() => void onConfirm()}
          className="inline-flex h-10 cursor-pointer items-center rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? '…' : confirmLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
        >
          Annuler
        </button>
      </div>
      <p className="mt-3 border-t border-[var(--ai-border)]/25 pt-2.5 text-xs text-[var(--text-tertiary)]">
        Rien n’est modifié tant que vous n’avez pas confirmé.
      </p>
    </section>
  );
}

function DocLabel({ candidate }: { candidate: AskActionCandidate }) {
  return (
    <span className="font-medium text-[var(--text-primary)]">
      {candidate.title}
    </span>
  );
}
