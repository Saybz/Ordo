'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import {
  Clock,
  Flag,
  FolderInput,
  GitCompareArrows,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import type {
  AlerteSummary,
  ComparisonProposal,
  DemarcheSummary,
  DocumentARanger,
  DocumentSummary,
} from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { ComparisonProposalCard } from '@/components/comparisons/comparison-proposal-card';
import { RecentRow } from '@/components/documents/recent-row';
import { FindingCard } from '@/components/findings/finding-card';
import {
  useRegisterPageRefresh,
  SyncAVerifierBadge,
} from '@/components/shell/app-shell';
import { ContentReveal } from '@/components/ui/content-reveal';
import { EmptyState } from '@/components/ui/empty-state';
import { HomeSkeleton, SkeletonBone } from '@/components/ui/skeleton';
import { dismissAlerte, listOpenAlertes } from '@/lib/api/alertes';
import { listComparisonProposals } from '@/lib/api/comparisons';
import { listDemarches } from '@/lib/api/demarches';
import { listARanger, listDocuments } from '@/lib/api/documents';
import { demarcheDueListLabel, demarcheDueUrgency } from '@/lib/demarche-due';
import { withReturnTo } from '@/lib/nav-return';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';

const RECENTS_HOME = 3;
const ALERTES_HOME = 3;
const COMPARE_HOME = 2;
const SUIVRE_HOME = 3;

/** Icône + titre + « Voir tout » sur une seule ligne (même axe vertical). */
function SectionHeading({
  icon: Icon,
  href,
  children,
}: {
  icon: LucideIcon;
  href?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-5 items-center gap-3">
      <h2 className="flex min-w-0 flex-1 items-center gap-1.5 text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
        <Icon
          aria-hidden
          className="size-3.5 shrink-0 text-[var(--text-tertiary)]"
          strokeWidth={2}
        />
        <span className="truncate leading-none">{children}</span>
      </h2>
      {href ? (
        <Link
          href={href}
          className="shrink-0 text-xs leading-none font-medium text-[var(--text-brand)]"
        >
          Voir tout
        </Link>
      ) : null}
    </div>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const [alertes, setAlertes] = useState<AlerteSummary[]>([]);
  const [recents, setRecents] = useState<DocumentSummary[]>([]);
  const [aRanger, setARanger] = useState<DocumentARanger[]>([]);
  const [compareProposals, setCompareProposals] = useState<
    ComparisonProposal[]
  >([]);
  const [aSuivre, setASuivre] = useState<DemarcheSummary[]>([]);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState('loading');
    setError(null);
    try {
      const [open, docs, proposed, comparisons, demarches] = await Promise.all([
        listOpenAlertes(),
        listDocuments(),
        listARanger(),
        listComparisonProposals(),
        listDemarches(),
      ]);
      setAlertes(sortAlertes(open));
      setARanger(proposed);
      setCompareProposals(comparisons.proposals.slice(0, COMPARE_HOME));
      setASuivre(pickASuivre(demarches));
      setRecents(docs.slice(0, RECENTS_HOME));
      const map: Record<string, string> = {};
      for (const d of docs) map[d.id] = d.title;
      setTitles(map);
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement');
      setState('error');
    }
  }, []);

  const refreshQuiet = useCallback(async () => {
    try {
      const [docs, open, proposed, comparisons, demarches] = await Promise.all([
        listDocuments(),
        listOpenAlertes(),
        listARanger(),
        listComparisonProposals(),
        listDemarches(),
      ]);
      setAlertes(sortAlertes(open));
      setARanger(proposed);
      setCompareProposals(comparisons.proposals.slice(0, COMPARE_HOME));
      setASuivre(pickASuivre(demarches));
      setRecents(docs.slice(0, RECENTS_HOME));
      const map: Record<string, string> = {};
      for (const d of docs) map[d.id] = d.title;
      setTitles(map);
    } catch {
      // garde l'état affiché
    }
  }, []);

  useWhen(Boolean(user), load);
  usePollWhile(
    recents.some((d) => d.readingStatus === 'en_analyse'),
    refreshQuiet,
  );

  async function onDismiss(id: string) {
    try {
      await dismissAlerte(id);
      setAlertes((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Dismiss impossible');
      throw err;
    }
  }

  useRegisterPageRefresh(() => {
    void refreshQuiet();
  });

  const homeAlertes = alertes.slice(0, ALERTES_HOME);
  const hero = homeAlertes[0];
  const restAlertes = homeAlertes.slice(1);

  return (
    <>
      <SyncAVerifierBadge count={alertes.length} />
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] md:text-3xl">
          Bonjour, {user?.displayName ?? ''}
        </h1>
        {state === 'ready' ? (
          <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
            {situationLine(alertes, aRanger.length)}
          </p>
        ) : state === 'loading' ? (
          <SkeletonBone className="mt-2 h-5 w-56 max-w-full rounded" />
        ) : null}
      </header>

      <ContentReveal
        state={state}
        loading={<HomeSkeleton />}
        error={
          <p className="text-[var(--status-error)]" role="alert">
            {error}{' '}
            <button
              type="button"
              className="underline"
              onClick={() => void load()}
            >
              Réessayer
            </button>
          </p>
        }
      >
        <div className="grid min-w-0 grid-cols-1 items-start gap-10 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-10">
            <section className="min-w-0">
              <div className="mb-4">
                <SectionHeading icon={TriangleAlert} href="/a-verifier">
                  À votre attention
                </SectionHeading>
                {alertes.length > 0 ? (
                  <p className="mt-1.5 text-xs text-[var(--text-tertiary)]">
                    {attentionSummary(alertes)}
                  </p>
                ) : null}
              </div>
              {alertes.length === 0 ? (
                <EmptyState message="Tout est sous contrôle." />
              ) : (
                <ul className="ordo-list-stagger flex flex-col gap-3">
                  {hero ? (
                    <li key={hero.id}>
                      <FindingCard
                        alerte={hero}
                        documentTitle={titles[hero.documentId]}
                        onDismiss={onDismiss}
                        featured
                      />
                    </li>
                  ) : null}
                  {restAlertes.map((a) => (
                    <li key={a.id}>
                      <FindingCard
                        alerte={a}
                        documentTitle={titles[a.documentId]}
                        onDismiss={onDismiss}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {aRanger.length > 0 ? (
              <section className="min-w-0">
                <div className="mb-4">
                  <SectionHeading icon={FolderInput} href="/a-ranger">
                    À ranger
                  </SectionHeading>
                </div>
                <ul className="ordo-list-stagger divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border border-[var(--border-default)]">
                  {aRanger.slice(0, 3).map((document) => (
                    <li key={document.id}>
                      <Link
                        href={withReturnTo(`/documents/${document.id}`, '/')}
                        className="flex items-baseline justify-between gap-3 px-4 py-2.5 text-sm hover:bg-[var(--background-subtle)]"
                      >
                        <span className="min-w-0 truncate font-medium text-[var(--text-primary)]">
                          {document.title}
                        </span>
                        <span
                          className="max-w-[45%] shrink-0 truncate text-right text-[var(--text-tertiary)]"
                          title={document.rangement.reason ?? undefined}
                        >
                          {document.rangement.path.join(' / ')}
                          {document.rangement.nouveau ? ' · nouveau' : ''}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {aSuivre.length > 0 ? (
              <section className="min-w-0">
                <div className="mb-4">
                  <SectionHeading icon={Flag} href="/demarches">
                    À suivre
                  </SectionHeading>
                </div>
                <ul className="ordo-list-stagger divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border border-[var(--border-default)]">
                  {aSuivre.map((demarche) => {
                    const urgency = demarcheDueUrgency(demarche.dueOn);
                    const dueLabel = demarcheDueListLabel(demarche.dueOn);
                    return (
                      <li key={demarche.id}>
                        <Link
                          href={withReturnTo(`/demarches/${demarche.id}`, '/')}
                          className="flex items-baseline justify-between gap-3 px-4 py-2.5 text-sm hover:bg-[var(--background-subtle)]"
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-[var(--text-primary)]">
                              {demarche.name}
                            </span>
                            {demarche.nextAction ? (
                              <span className="mt-0.5 block truncate text-xs text-[var(--text-secondary)]">
                                Ensuite · {demarche.nextAction}
                              </span>
                            ) : null}
                          </span>
                          <span
                            className={`max-w-[40%] shrink-0 truncate text-right text-xs ${
                              urgency === 'overdue'
                                ? 'font-medium text-[var(--status-error)]'
                                : urgency === 'soon'
                                  ? 'font-medium text-[var(--status-warning-accent)]'
                                  : 'text-[var(--text-tertiary)]'
                            }`}
                          >
                            {dueLabel}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}

            {compareProposals.length > 0 ? (
              <section className="min-w-0">
                <div className="mb-4">
                  <SectionHeading icon={GitCompareArrows}>
                    À comparer
                  </SectionHeading>
                </div>
                <ul className="ordo-list-stagger flex flex-col gap-3">
                  {compareProposals.map((proposal) => (
                    <li
                      key={`${proposal.documentA.id}:${proposal.documentB.id}`}
                    >
                      <ComparisonProposalCard
                        proposal={proposal}
                        onDismissed={() => {
                          // L’API bloque l’ancre : on retire toute carte pour ce documentA.
                          setCompareProposals((prev) =>
                            prev.filter(
                              (p) => p.documentA.id !== proposal.documentA.id,
                            ),
                          );
                        }}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <section className="min-w-0 lg:sticky lg:top-8 lg:self-start">
            <div className="mb-4">
              <SectionHeading icon={Clock} href="/recents">
                Récemment ajoutés
              </SectionHeading>
            </div>
            {recents.length === 0 ? (
              <EmptyState
                message={
                  user?.role === 'demo'
                    ? 'Aucun document récent dans cette démo.'
                    : 'Importez un premier document pour commencer.'
                }
                action={{ label: 'Mes documents', href: '/documents' }}
              />
            ) : (
              <ul className="ordo-list-stagger divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border border-[var(--border-default)]">
                {recents.map((d) => (
                  <li key={d.id}>
                    <RecentRow document={d} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </ContentReveal>
    </>
  );
}

/** Urgentes d’abord, pour que la hero soit toujours la plus pressante. */
function sortAlertes(items: AlerteSummary[]): AlerteSummary[] {
  return [...items].sort((a, b) => {
    if (a.priority === b.priority) return 0;
    return a.priority === 'urgente' ? -1 : 1;
  });
}

/** En cours avec échéance overdue/soon, retard d’abord, 3 max. */
function pickASuivre(items: DemarcheSummary[]): DemarcheSummary[] {
  return items
    .filter(
      (d) => d.state === 'en_cours' && demarcheDueUrgency(d.dueOn) != null,
    )
    .sort((a, b) => {
      const ua = demarcheDueUrgency(a.dueOn);
      const ub = demarcheDueUrgency(b.dueOn);
      if (ua === 'overdue' && ub !== 'overdue') return -1;
      if (ub === 'overdue' && ua !== 'overdue') return 1;
      return (a.dueOn ?? '').localeCompare(b.dueOn ?? '');
    })
    .slice(0, SUIVRE_HOME);
}

function situationLine(alertes: AlerteSummary[], aRangerCount: number): string {
  const urgentes = alertes.filter((a) => a.priority === 'urgente').length;
  const notes = alertes.length - urgentes;
  const parts: string[] = [];
  if (urgentes > 0) {
    parts.push(`${urgentes} urgente${urgentes > 1 ? 's' : ''}`);
  }
  if (notes > 0) {
    parts.push(`${notes} à noter`);
  }
  if (aRangerCount > 0) {
    parts.push(
      aRangerCount === 1
        ? '1 document à ranger'
        : `${aRangerCount} documents à ranger`,
    );
  }
  if (parts.length === 0) {
    return 'Rien d’urgent. Votre bibliothèque est à jour.';
  }
  return parts.join(' · ');
}

function attentionSummary(alertes: AlerteSummary[]): string {
  const urgentes = alertes.filter(
    (alerte) => alerte.priority === 'urgente',
  ).length;
  const notes = alertes.length - urgentes;
  const parts = [
    urgentes > 0 ? `${urgentes} urgente${urgentes > 1 ? 's' : ''}` : '',
    notes > 0 ? `${notes} à noter` : '',
  ].filter((part) => part.length > 0);
  const counts = parts.join(' · ');
  if (alertes.length > ALERTES_HOME) {
    return `${counts} · les ${ALERTES_HOME} premières sont ici`;
  }
  return counts;
}
