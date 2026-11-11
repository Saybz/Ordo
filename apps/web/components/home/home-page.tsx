'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import {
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
import { demarcheDueUrgency } from '@/lib/demarche-due';
import { pageMeasure } from '@/lib/page-measure';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';

/** Desktop : 6. Mobile (sous lg) : seules les 3 premières restent visibles. */
const RECENTS_HOME = 6;
const RECENTS_HOME_MOBILE = 3;
const ALERTES_HOME = 3;
const COMPARE_HOME = 2;
const SUIVRE_HOME = 3;

/** Titre de section primaire (attention) — uppercase discret + Voir tout. */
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

/** Pastille de suite (ranger / suivre / comparer) — secondaire au héros. */
function FollowUpChip({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="inline-flex h-9 max-w-full items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:border-[var(--text-brand)]/35 hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)]"
    >
      <Icon
        aria-hidden
        className="size-3.5 shrink-0 text-[var(--text-tertiary)]"
        strokeWidth={1.75}
      />
      <span className="truncate">{label}</span>
    </Link>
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
  const hasFollowUps =
    aRanger.length > 0 || aSuivre.length > 0 || compareProposals.length > 0;

  return (
    <div className={pageMeasure.library}>
      <SyncAVerifierBadge count={alertes.length} />
      <header className="mb-10">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] md:text-3xl">
          Bonjour, {user?.displayName ?? ''}
        </h1>
        {state === 'ready' ? (
          <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
            {situationLine(alertes, aRanger.length, aSuivre.length)}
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
        <div className="grid min-w-0 grid-cols-1 items-start gap-12 lg:grid-cols-2 lg:gap-14">
          <div className="flex min-w-0 flex-col gap-8">
            <section className="min-w-0">
              <div className="mb-4">
                <SectionHeading icon={TriangleAlert} href="/a-verifier">
                  À votre attention
                </SectionHeading>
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

            {hasFollowUps ? (
              <section className="min-w-0" aria-label="Autres suites">
                <div className="flex flex-wrap gap-2">
                  {aRanger.length > 0 ? (
                    <FollowUpChip
                      href="/a-ranger"
                      icon={FolderInput}
                      label={
                        aRanger.length === 1
                          ? '1 à ranger'
                          : `${aRanger.length} à ranger`
                      }
                    />
                  ) : null}
                  {aSuivre.length > 0 ? (
                    <FollowUpChip
                      href="/demarches"
                      icon={Flag}
                      label={
                        aSuivre.length === 1
                          ? '1 à suivre'
                          : `${aSuivre.length} à suivre`
                      }
                    />
                  ) : null}
                  {compareProposals.length > 0 ? (
                    <FollowUpChip
                      href="#a-comparer"
                      icon={GitCompareArrows}
                      label={
                        compareProposals.length === 1
                          ? '1 à comparer'
                          : `${compareProposals.length} à comparer`
                      }
                    />
                  ) : null}
                </div>

                {compareProposals.length > 0 ? (
                  <div id="a-comparer" className="mt-5 scroll-mt-24">
                    <p className="mb-3 text-sm text-[var(--text-secondary)]">
                      Ordo suggère de comparer
                    </p>
                    <ul className="ordo-list-stagger flex flex-col gap-3">
                      {compareProposals.map((proposal) => (
                        <li
                          key={`${proposal.documentA.id}:${proposal.documentB.id}`}
                        >
                          <ComparisonProposalCard
                            proposal={proposal}
                            onDismissed={() => {
                              setCompareProposals((prev) =>
                                prev.filter(
                                  (p) =>
                                    p.documentA.id !== proposal.documentA.id,
                                ),
                              );
                            }}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </section>
            ) : null}
          </div>

          <section className="min-w-0 lg:sticky lg:top-8 lg:self-start">
            <div className="mb-3 flex min-h-5 items-center gap-3">
              <h2 className="min-w-0 flex-1 text-sm font-medium text-[var(--text-secondary)]">
                Récemment ajoutés
              </h2>
              <Link
                href="/recents"
                className="shrink-0 text-xs font-medium text-[var(--text-brand)]"
              >
                Voir tout
              </Link>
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
              <ul className="ordo-list-stagger divide-y divide-[var(--border-default)]">
                {recents.map((d, index) => (
                  <li
                    key={d.id}
                    className={
                      index >= RECENTS_HOME_MOBILE ? 'max-lg:hidden' : undefined
                    }
                  >
                    <RecentRow document={d} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </ContentReveal>
    </div>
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

function situationLine(
  alertes: AlerteSummary[],
  aRangerCount: number,
  aSuivreCount: number,
): string {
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
  if (aSuivreCount > 0) {
    parts.push(
      aSuivreCount === 1
        ? '1 démarche à suivre'
        : `${aSuivreCount} démarches à suivre`,
    );
  }
  if (parts.length === 0) {
    return 'Rien d’urgent. Votre bibliothèque est à jour.';
  }
  return parts.join(' · ');
}
