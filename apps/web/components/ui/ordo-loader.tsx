import { OrdoMarkSvg } from '@/components/brand/ordo-mark';

type OrdoLoaderSize = 'sm' | 'md' | 'lg';

type OrdoLoaderProps = {
  /** Texte annoncé aux lecteurs d’écran (et affiché si `showLabel`). */
  label?: string;
  size?: OrdoLoaderSize;
  /** Affiche le libellé sous le logo (écrans plein). */
  showLabel?: boolean;
  className?: string;
};

const PX: Record<OrdoLoaderSize, number> = {
  sm: 28,
  md: 40,
  lg: 56,
};

/**
 * Chargeur Ordo : le signe tourne ; des traits partent de l’anneau intérieur
 * vers l’extérieur (trouver un document dans la bibliothèque).
 */
export function OrdoLoader({
  label = 'Chargement…',
  size = 'md',
  showLabel = false,
  className = '',
}: OrdoLoaderProps) {
  const px = PX[size];

  return (
    <div
      role="status"
      aria-label={label}
      className={`flex flex-col items-center gap-3 text-[var(--action-primary)] ${className}`}
    >
      <OrdoMarkSvg
        variant="loader"
        width={px}
        height={px}
        className="ordo-loader"
      />
      {showLabel ? (
        <p className="text-sm text-[var(--text-tertiary)]">{label}</p>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </div>
  );
}

/** Écran plein centré (auth, shell, Suspense). */
export function LoadingScreen({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center">
      <OrdoLoader size="lg" label={label} showLabel />
    </div>
  );
}

/** Zone de contenu en attente (listes, fiches). */
export function PageLoader({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div className="ordo-empty-in flex justify-center py-12">
      <OrdoLoader size="md" label={label} showLabel />
    </div>
  );
}
