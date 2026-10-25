/** Os de skeleton avec reflet gauche → droite en boucle. */
export function SkeletonBone({ className = '' }: { className?: string }) {
  return (
    <div className={`ordo-skeleton-bone ${className}`.trim()} aria-hidden />
  );
}

/** Ligne type bibliothèque (icône + titre + colonnes). */
export function DocumentsTableSkeleton({
  rows = 6,
  withHeader = true,
}: {
  rows?: number;
  withHeader?: boolean;
}) {
  return (
    <div className="space-y-2" aria-busy aria-label="Chargement…">
      {withHeader ? (
        <div className="hidden md:grid md:grid-cols-[minmax(0,1fr)_7rem_5rem_7rem] md:gap-3 md:px-4">
          <SkeletonBone className="h-3 w-12 rounded" />
          <SkeletonBone className="h-3 w-14 rounded" />
          <SkeletonBone className="hidden h-3 w-10 rounded lg:block" />
          <SkeletonBone className="h-3 w-16 rounded" />
        </div>
      ) : null}
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="grid grid-cols-1 items-center gap-3 rounded-2xl border border-[var(--border-default)] px-4 py-3 md:grid-cols-[minmax(0,1fr)_7rem_5rem_7rem]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <SkeletonBone className="h-10 w-10 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <SkeletonBone className="h-4 w-[70%] max-w-[14rem] rounded" />
              <SkeletonBone className="hidden h-3 w-[45%] max-w-[10rem] rounded md:block" />
            </div>
          </div>
          <SkeletonBone className="hidden h-4 w-16 rounded md:block" />
          <SkeletonBone className="hidden h-4 w-12 rounded lg:block" />
          <SkeletonBone className="hidden h-4 w-20 rounded md:block" />
        </div>
      ))}
    </div>
  );
}

/** Cartes type Finding (accueil / À vérifier). */
export function FindingListSkeleton({ cards = 2 }: { cards?: number }) {
  return (
    <div
      className="flex max-w-2xl flex-col gap-3"
      aria-busy
      aria-label="Chargement…"
    >
      <SkeletonBone className="h-5 w-24 rounded" />
      {Array.from({ length: cards }, (_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-4"
        >
          <SkeletonBone className="h-5 w-20 rounded-full" />
          <SkeletonBone className="mt-3 h-4 w-full rounded" />
          <SkeletonBone className="mt-2 h-4 w-[80%] rounded" />
          <SkeletonBone className="mt-3 h-3 w-40 rounded" />
        </div>
      ))}
    </div>
  );
}

/**
 * Accueil : colonne gauche Attention + À ranger · droite Récents (3).
 * La ligne de situation sous Bonjour est hors de ce bloc (header page).
 */
export function HomeSkeleton() {
  return (
    <div
      className="grid min-w-0 grid-cols-1 items-start gap-10 lg:grid-cols-2"
      aria-busy
      aria-label="Chargement…"
    >
      <div className="flex min-w-0 flex-col gap-10">
        <section className="min-w-0">
          <div className="mb-4">
            <div className="flex items-center justify-between gap-3">
              <SkeletonBone className="h-3.5 w-36 rounded" />
              <SkeletonBone className="h-4 w-16 rounded" />
            </div>
            <SkeletonBone className="mt-2 h-3 w-48 rounded" />
          </div>
          <ul className="flex flex-col gap-3">
            <li>
              <div className="min-w-0 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-5">
                <SkeletonBone className="h-5 w-20 rounded-full" />
                <SkeletonBone className="mt-3 h-5 w-full rounded" />
                <SkeletonBone className="mt-2 h-5 w-[80%] rounded" />
                <div className="mt-3 flex items-center gap-2">
                  <SkeletonBone className="h-3.5 w-28 rounded" />
                  <SkeletonBone className="h-3 w-14 rounded" />
                </div>
                <SkeletonBone className="mt-4 h-10 w-36 rounded-xl" />
              </div>
            </li>
            <li>
              <div className="min-w-0 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-4">
                <SkeletonBone className="h-5 w-20 rounded-full" />
                <SkeletonBone className="mt-3 h-4 w-full rounded" />
                <SkeletonBone className="mt-2 h-4 w-[88%] rounded" />
              </div>
            </li>
          </ul>
        </section>

        <section className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <SkeletonBone className="h-3.5 w-24 rounded" />
            <SkeletonBone className="h-4 w-16 rounded" />
          </div>
          <ul className="divide-y divide-[var(--border-default)] rounded-2xl border border-[var(--border-default)] px-4">
            {Array.from({ length: 2 }, (_, i) => (
              <li
                key={i}
                className="flex items-baseline justify-between gap-3 py-2.5"
              >
                <SkeletonBone className="h-4 w-[55%] max-w-[12rem] rounded" />
                <SkeletonBone className="h-3.5 w-20 shrink-0 rounded" />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="min-w-0">
        <div className="mb-4 flex items-center justify-between gap-3">
          <SkeletonBone className="h-3.5 w-36 rounded" />
          <SkeletonBone className="h-4 w-16 rounded" />
        </div>
        <ul className="divide-y divide-[var(--border-default)]">
          {Array.from({ length: 3 }, (_, i) => (
            <li key={i} className="flex items-center gap-3 py-2">
              <SkeletonBone className="h-4 min-w-0 flex-1 rounded" />
              <SkeletonBone className="h-5 w-14 shrink-0 rounded-full" />
              <SkeletonBone className="h-3.5 w-12 shrink-0 rounded" />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Titre dossier (à placer dans la rangée actions). */
export function FolderTitleSkeleton() {
  return (
    <SkeletonBone className="h-8 w-40 shrink-0 rounded-lg sm:w-48 md:h-9 md:w-56" />
  );
}

/** Corbeille / démarches : lignes compactes. */
export function SimpleListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <ul className="flex flex-col gap-2" aria-busy aria-label="Chargement…">
      {Array.from({ length: rows }, (_, i) => (
        <li
          key={i}
          className="flex items-center gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-3"
        >
          <SkeletonBone className="h-10 w-10 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <SkeletonBone className="h-4 w-[60%] rounded" />
            <SkeletonBone className="h-3 w-[40%] rounded" />
          </div>
          <SkeletonBone className="h-10 w-24 shrink-0 rounded-xl" />
        </li>
      ))}
    </ul>
  );
}

/** Liste /demarches : onglets catégorie + liste groupée (colonnes légères dès md). */
export function DemarchesListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div
      className="flex max-w-3xl flex-col gap-4"
      aria-busy
      aria-label="Chargement…"
    >
      <SkeletonBone className="h-11 w-full max-w-sm rounded-xl" />
      <ul className="divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)]">
        {Array.from({ length: rows }, (_, i) => (
          <li
            key={i}
            className="flex items-center gap-3 px-4 py-3 md:gap-4 md:px-5 md:py-3.5"
          >
            <SkeletonBone className="h-9 w-9 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1 space-y-2">
              <SkeletonBone className="h-4 w-[55%] rounded" />
              <SkeletonBone className="h-3 w-[40%] rounded md:hidden" />
            </div>
            <SkeletonBone className="hidden h-3 w-28 shrink-0 rounded md:block" />
            <SkeletonBone className="hidden h-3 w-44 shrink-0 rounded md:block" />
            <SkeletonBone className="h-8 w-8 shrink-0 rounded-lg" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Fiche /demarches/[id] : retour + titre/actions + section Documents. */
export function DemarcheDetailSkeleton() {
  return (
    <div aria-busy aria-label="Chargement…">
      <SkeletonBone className="mb-2 h-4 w-28 rounded" />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0 space-y-2">
          <SkeletonBone className="h-8 w-48 max-w-full rounded-lg md:h-9 md:w-64" />
          <SkeletonBone className="h-4 w-36 rounded" />
        </div>
        <div className="flex shrink-0 gap-2">
          <SkeletonBone className="h-10 w-28 rounded-xl" />
          <SkeletonBone className="h-10 w-10 rounded-xl" />
        </div>
      </div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
          Documents
        </h2>
        <SkeletonBone className="h-10 w-44 rounded-xl" />
      </div>
      <DocumentsTableSkeleton rows={4} withHeader={false} />
    </div>
  );
}

/** /boite : carte compte + carte pointillée « ajouter ». */
export function BoiteSkeleton() {
  return (
    <div
      className="grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2"
      aria-busy
      aria-label="Chargement…"
    >
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-4">
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <SkeletonBone className="h-10 w-10 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <SkeletonBone className="h-4 w-40 max-w-full rounded" />
              <SkeletonBone className="h-3 w-24 max-w-full rounded" />
            </div>
          </div>
          <SkeletonBone className="h-10 w-full rounded-xl" />
          <div className="border-t border-[var(--border-default)] pt-3">
            <SkeletonBone className="h-4 w-24 rounded" />
          </div>
        </div>
      </div>
      <div className="flex min-h-[11.5rem] flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-[var(--border-default)] p-4">
        <SkeletonBone className="h-10 w-10 rounded-xl" />
        <SkeletonBone className="h-4 w-32 rounded" />
        <SkeletonBone className="h-3 w-24 rounded" />
      </div>
    </div>
  );
}

/** Fiche document : fil, titre/actions, meta, feuille. */
export function DocumentDetailSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-3xl"
      aria-busy
      aria-label="Chargement…"
    >
      <SkeletonBone className="mb-4 h-4 w-28 rounded" />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <SkeletonBone className="h-8 w-56 max-w-full rounded-lg md:h-9 md:w-72" />
        <div className="flex gap-2">
          <SkeletonBone className="h-10 w-10 rounded-xl" />
          <SkeletonBone className="h-10 w-10 rounded-xl" />
          <SkeletonBone className="h-10 w-10 rounded-xl" />
        </div>
      </div>
      <SkeletonBone className="mb-4 h-4 w-64 max-w-full rounded" />
      <DocumentSheetSkeleton />
    </div>
  );
}

/** Comparaison : quelques blocs d’écarts. */
export function ComparisonSkeleton() {
  return (
    <div
      className="mt-6 flex flex-col gap-3"
      aria-busy
      aria-label="Chargement…"
    >
      <SkeletonBone className="h-16 w-full rounded-2xl" />
      <SkeletonBone className="h-16 w-full rounded-2xl" />
      <SkeletonBone className="h-24 w-full rounded-2xl" />
    </div>
  );
}

/** Silhouette feuille PDF / image (aperçu fiche). */
export function DocumentSheetSkeleton() {
  return (
    <div
      className="relative h-[28rem] overflow-hidden rounded-sm bg-[var(--background-elevated)] shadow-[0_0_0_1px_rgba(26,25,23,0.08)]"
      aria-busy
      aria-label="Chargement de l'aperçu"
    >
      <div className="space-y-3 p-8">
        <SkeletonBone className="h-3 w-[40%] rounded" />
        <SkeletonBone className="h-3 w-full rounded" />
        <SkeletonBone className="h-3 w-[92%] rounded" />
        <SkeletonBone className="h-3 w-[85%] rounded" />
        <SkeletonBone className="mt-6 h-3 w-full rounded" />
        <SkeletonBone className="h-3 w-[88%] rounded" />
        <SkeletonBone className="h-3 w-[70%] rounded" />
      </div>
    </div>
  );
}
