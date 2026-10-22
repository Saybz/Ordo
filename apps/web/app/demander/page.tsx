'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { SearchX } from 'lucide-react';
import type { AskResponse } from '@ordo/shared-types';
import { AnswerCard } from '@/components/ask/answer-card';
import { AskForm } from '@/components/ask/ask-form';
import { AskSources } from '@/components/ask/ask-sources';
import { useAuth } from '@/components/auth-provider';
import { AppShell } from '@/components/shell/app-shell';
import { askOrdo } from '@/lib/api/ask';
import { rememberAskQuestion } from '@/lib/ask-history';
import { askHref } from '@/lib/ask-sources';
import { useWhen } from '@/lib/use-when';
import { PageLoader } from '@/components/ui/ordo-loader';

const EXAMPLES = [
  'Quel est le préavis de mon bail ?',
  'Quand payer la taxe foncière ?',
  'Où est mon attestation d’assurance ?',
];

function DemanderResult() {
  const { user } = useAuth();
  const params = useSearchParams();
  const question = params.get('q')?.trim() ?? '';
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    question ? 'loading' : 'idle',
  );
  const [result, setResult] = useState<AskResponse | null>(null);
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
    try {
      const response = await askOrdo(question);
      if (request !== latest.current) return;
      setResult(response);
      setState('ready');
    } catch (err) {
      if (request !== latest.current) return;
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, [question]);

  useWhen(Boolean(user) && question.length > 0, load);

  useEffect(() => {
    if (question) rememberAskQuestion(question, localStorage);
  }, [question]);

  return (
    <div className="mx-auto w-full max-w-3xl">
      <h1 className="mb-4 hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
        Demander à Ordo
      </h1>
      <div className="mb-6">
        <AskForm key={question} initialQuestion={question} />
      </div>

      {state === 'idle' ? (
        <Idle />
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
      ) : result && result.sources.length === 0 ? (
        <NothingFound question={question} message={result.answer} />
      ) : result ? (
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

function Idle() {
  return (
    <div className="text-sm text-[var(--text-secondary)]">
      <p className="mb-3">
        La réponse s&apos;appuie sur le texte de vos documents et cite la page.
      </p>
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
    <AppShell>
      <Suspense fallback={<PageLoader />}>
        <DemanderResult />
      </Suspense>
    </AppShell>
  );
}
