/**
 * Largeurs de contenu pour grands écrans (ultrawide).
 * Shell plein écran ; la zone utile est plafonnée et alignée à gauche.
 *
 * @see docs/design/responsive.md — « Grands écrans »
 */
export const pageMeasure = {
  /** Listes à peu de colonnes (Démarches, Corbeille). */
  list: 'w-full max-w-6xl',
  /** Bibliothèque dense + Accueil 2 colonnes. */
  library: 'w-full max-w-7xl',
  /** Colonne de lecture / Demander. */
  read: 'w-full max-w-3xl',
  /** Findings seuls, Boîte. */
  narrow: 'w-full max-w-2xl',
} as const;
