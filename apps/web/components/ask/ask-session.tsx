'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SearchX } from 'lucide-react';
import type { AskContext, AskProposeResponse } from '@ordo/shared-types';
import { ActionProposalCard } from '@/components/ask/action-proposal-card';
import { AnswerCard } from '@/components/ask/answer-card';
import { AskSources } from '@/components/ask/ask-sources';
import { ClarifyCard } from '@/components/ask/clarify-card';
import { DemoLimitNotice } from '@/components/ask/demo-limit-notice';
import { proposeAsk } from '@/lib/api/ask';
import { rememberAskQuestion } from '@/lib/ask-history';
import { demoLimitFromError, type DemoLimitInfo } from '@/lib/demo-limit';
import { useWhen } from '@/lib/use-when';

export type AskSessionState = 'idle' | 'loading' | 'ready' | 'error';

export function useAskSession(
  question: string,
  context: AskContext | undefined,
  enabled: boolean,
) {
  const [state, setState] = useState<AskSessionState>(
    question ? 'loading' : 'idle',
  );
  const [result, setResult] = useState<AskProposeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState<DemoLimitInfo | null>(null);
  const latest = useRef(0);
  const documentId = context?.documentId;
  const folderId = context?.folderId;
  const demarcheId = context?.demarcheId;

  const load = useCallback(async () => {
    const request = ++latest.current;
    if (!question) {
      setState('idle');
      setResult(null);
      return;
    }
    setState('loading');
    setError(null);
    setLimit(null);
    const ctx = {
      ...(documentId ? { documentId } : {}),
      ...(folderId ? { folderId } : {}),
      ...(demarcheId ? { demarcheId } : {}),
    };
    try {
      const response = await proposeAsk(
        question,
        Object.keys(ctx).length > 0 ? ctx : undefined,
      );
      if (request !== latest.current) return;
      setResult(response);
      setState('ready');
    } catch (err) {
      if (request !== latest.current) return;
      const demoLimit = demoLimitFromError(err);
      setLimit(demoLimit);
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, [question, documentId, folderId, demarcheId]);

  useWhen(enabled && question.length > 0, load);

  useEffect(() => {
    if (question) rememberAskQuestion(question, localStorage);
  }, [question]);

  return { state, result, error, limit, reload: load };
}

type AskSessionBodyProps = {
  question: string;
  state: AskSessionState;
  result: AskProposeResponse | null;
  error: string | null;
  limit?: DemoLimitInfo | null;
  onRetry: () => void;
  onCancelAction: () => void;
  onActionDone: (href: string, message: string) => void;
  /** Si fourni : suggestions « À préciser » restent dans le dock. */
  onPickSuggestion?: (question: string) => void;
  /** Dock inline : fermer avant un lien vers une fiche / la bibliothèque. */
  onLeave?: () => void;
};

/** Corps commun : chargement, erreur, clarifier, action, réponse. */
export function AskSessionBody({
  question,
  state,
  result,
  error,
  limit,
  onRetry,
  onCancelAction,
  onActionDone,
  onPickSuggestion,
  onLeave,
}: AskSessionBodyProps) {
  if (state === 'idle') return null;

  if (state === 'loading') {
    return <AskSkeleton />;
  }

  if (state === 'error') {
    if (limit) {
      return <DemoLimitNotice limit={limit} onRetry={onRetry} />;
    }
    return (
      <div
        role="alert"
        className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-5 py-4 text-sm"
      >
        <p className="text-[var(--status-error)]">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 cursor-pointer font-medium text-[var(--text-brand)] hover:underline"
        >
          Réessayer
        </button>
      </div>
    );
  }

  if (result?.kind === 'clarify') {
    return (
      <ClarifyCard
        message={result.message}
        suggestions={result.suggestions}
        onPick={onPickSuggestion}
      />
    );
  }

  if (result?.kind === 'action') {
    return (
      <ActionProposalCard
        proposal={result}
        onCancel={onCancelAction}
        onDone={onActionDone}
      />
    );
  }

  if (result?.kind === 'answer' && result.sources.length === 0) {
    return (
      <NothingFound
        question={question}
        message={result.answer}
        onLeave={onLeave}
      />
    );
  }

  if (result?.kind === 'answer') {
    return (
      <div className="space-y-8">
        <AnswerCard
          answer={result.answer}
          sourceCount={result.sources.length}
        />
        <AskSources sources={result.sources} onLeave={onLeave} />
      </div>
    );
  }

  return null;
}

function NothingFound({
  question,
  message,
  onLeave,
}: {
  question: string;
  message: string | null;
  onLeave?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-5 py-6 text-center text-sm">
      <SearchX
        aria-hidden
        className="mx-auto mb-2 h-6 w-6 text-[var(--icon-default)]"
        strokeWidth={1.5}
      />
      <p className="font-medium text-[var(--text-primary)]">
        {message ?? "Je n'ai rien trouvé dans vos documents."}
      </p>
      <p className="mt-1 text-[var(--text-secondary)]">
        Essayez un mot écrit sur le papier : un nom, un montant, une date.
      </p>
      <Link
        href={`/documents?q=${encodeURIComponent(question)}`}
        onClick={onLeave}
        className="mt-3 inline-block font-medium text-[var(--text-brand)] hover:underline"
      >
        Chercher « {question} » dans Mes documents
      </Link>
    </div>
  );
}

function AskSkeleton() {
  return (
    <div className="space-y-8" aria-busy>
      <span className="sr-only">Recherche dans vos documents…</span>
      <div className="space-y-2.5 rounded-2xl bg-[var(--ai-subtle)] px-5 py-5">
        <div className="h-3 w-20 rounded bg-[var(--background-subtle)]" />
        <div className="h-4 w-full rounded bg-[var(--background-subtle)]" />
        <div className="h-4 w-5/6 rounded bg-[var(--background-subtle)]" />
      </div>
      <div className="space-y-2.5">
        <div className="h-3 w-32 rounded bg-[var(--background-subtle)]" />
        <div className="h-20 rounded-2xl bg-[var(--background-subtle)]" />
        <div className="h-20 rounded-2xl bg-[var(--background-subtle)]" />
      </div>
    </div>
  );
}
