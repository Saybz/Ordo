'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { SearchX } from 'lucide-react';
import type { AskProposeResponse } from '@ordo/shared-types';
import { ActionProposalCard } from '@/components/ask/action-proposal-card';
import { AnswerCard } from '@/components/ask/answer-card';
import { AskForm } from '@/components/ask/ask-form';
import { AskSources } from '@/components/ask/ask-sources';
import { ClarifyCard } from '@/components/ask/clarify-card';
import { useAuth } from '@/components/auth-provider';
import { useToast } from '@/components/ui/toast-provider';
import { proposeAsk } from '@/lib/api/ask';
import { askContextFromSearchParams } from '@/lib/ask-context';
import { rememberAskQuestion } from '@/lib/ask-history';
import { askHref } from '@/lib/ask-sources';
import { useWhen } from '@/lib/use-when';
import { PageLoader } from '@/components/ui/ordo-loader';

const EXAMPLES = [
  'Quel est le préavis de mon bail ?',
  'Compare ce document avec un autre devis',
  'Crée une démarche Impôts 2026',
];

function DemanderResult() {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const params = useSearchParams();
  const question = params.get('q')?.trim() ?? '';
  const docId = params.get('doc')?.trim() || undefined;
  const folderId = params.get('folder')?.trim() || undefined;
  const demarcheId = params.get('demarche')?.trim() || undefined;
  const context = askContextFromSearchParams((key) => params.get(key));
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    question ? 'loading' : 'idle',
  );
  const [result, setResult] = useState<AskProposeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    if (!question) {
      setState('idle');
      setResult(null);
      return;
    }
    setState('loading');
    setError(null);
    const ctx = {
      ...(docId ? { documentId: docId } : {}),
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
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, [question, docId, folderId, demarcheId]);

  useWhen(Boolean(user) && question.length > 0, load);

  useEffect(() => {
    if (question) rememberAskQuestion(question, localStorage);
  }, [question]);

  function clearResult() {
    setResult(null);
    setState('idle');
    router.replace('/demander', { scroll: false });
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <h1 className="mb-4 hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
        Demander à Ordo
      </h1>
      {context.documentId ? (
        <p className="mb-3 text-xs text-[var(--text-tertiary)]">
          Contexte : document ouvert — vous pouvez dire « ce document ».
        </p>
      ) : null}
      <div className="mb-6">
        <AskForm
          key={`${question}:${context.documentId ?? ''}`}
          initialQuestion={question}
          context={context}
        />
      </div>

      {state === 'idle' ? (
        <Idle contextDoc={Boolean(context.documentId)} />
      ) : state === 'loading' ? (
        <AskSkeleton />
      ) : state === 'error' ? (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-5 py-4 text-sm"
        >
          <p className="text-[var(--status-error)]">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-2 cursor-pointer font-medium text-[var(--text-brand)] hover:underline"
          >
            Réessayer
          </button>
        </div>
      ) : result?.kind === 'clarify' ? (
        <ClarifyCard message={result.message} />
      ) : result?.kind === 'action' ? (
        <ActionProposalCard
          proposal={result}
          onCancel={clearResult}
          onDone={(href, message) => {
            toast({ message });
            router.push(href);
          }}
        />
      ) : result?.kind === 'answer' && result.sources.length === 0 ? (
        <NothingFound question={question} message={result.answer} />
      ) : result?.kind === 'answer' ? (
        <div className="space-y-8">
          <AnswerCard
            answer={result.answer}
            sourceCount={result.sources.length}
          />
          <AskSources sources={result.sources} />
        </div>
      ) : null}
    </div>
  );
}

function Idle({ contextDoc }: { contextDoc: boolean }) {
  return (
    <div className="text-sm text-[var(--text-secondary)]">
      <p className="mb-3">
        Posez une question sur vos documents, ou demandez une action (comparer,
        créer une démarche). Ordo résume et demande confirmation avant d’agir.
      </p>
      {contextDoc ? (
        <p className="mb-3 text-[var(--text-tertiary)]">
          Vous êtes sur une fiche : « ce document » désigne celui que vous
          consultez.
        </p>
      ) : null}
      <ul className="flex flex-wrap gap-2">
        {EXAMPLES.map((example) => (
          <li key={example}>
            <Link
              href={askHref(example) ?? '/demander'}
              className="inline-block rounded-full border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 py-1.5 text-[var(--text-primary)] hover:border-[var(--action-primary)]"
            >
              {example}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NothingFound({
  question,
  message,
}: {
  question: string;
  message: string | null;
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

export default function DemanderPage() {
  return (
    <>
      <Suspense fallback={<PageLoader />}>
        <DemanderResult />
      </Suspense>
    </>
  );
}
