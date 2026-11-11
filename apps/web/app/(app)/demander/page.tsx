'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { AskForm } from '@/components/ask/ask-form';
import { DemoLimitHint } from '@/components/ask/demo-limit-notice';
import { AskSessionBody, useAskSession } from '@/components/ask/ask-session';
import { useAuth } from '@/components/auth-provider';
import { useToast } from '@/components/ui/toast-provider';
import { askContextFromSearchParams } from '@/lib/ask-context';
import { askHref } from '@/lib/ask-sources';
import { pageMeasure } from '@/lib/page-measure';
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
  const context = askContextFromSearchParams((key) => params.get(key));
  const { state, result, error, limit, reload } = useAskSession(
    question,
    context,
    Boolean(user),
  );
  const isDemo = user?.role === 'demo';

  function clearResult() {
    router.replace('/demander', { scroll: false });
  }

  return (
    <div className={`mx-auto ${pageMeasure.read}`}>
      <h1 className="mb-4 hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
        Demander à Ordo
      </h1>
      {context.documentId ? (
        <p className="mb-3 text-xs text-[var(--text-tertiary)]">
          Contexte : document ouvert — vous pouvez dire « ce document ».
        </p>
      ) : null}
      {isDemo ? (
        <div className="mb-3">
          <DemoLimitHint />
        </div>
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
      ) : (
        <AskSessionBody
          question={question}
          state={state}
          result={result}
          error={error}
          limit={limit}
          onRetry={() => void reload()}
          onCancelAction={clearResult}
          onActionDone={(href, message) => {
            toast({ message });
            router.push(href);
          }}
        />
      )}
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

export default function DemanderPage() {
  return (
    <>
      <Suspense fallback={<PageLoader />}>
        <DemanderResult />
      </Suspense>
    </>
  );
}
