import {
  Clock,
  Flag,
  Folder,
  Inbox,
  LayoutGrid,
  Star,
  Trash2,
  type LucideIcon,
} from 'lucide-react';

export type NavItem = {
  href: string;
  label: string;
  /** Libellé des onglets mobile, où la place manque. */
  shortLabel?: string;
  icon: LucideIcon;
  /**
   * Remplace le remplissage par défaut quand l'icône a des traits intérieurs (aiguilles, rayures) :
   * ils prennent la couleur de fond de l'entrée active, identique dans barre latérale, tiroir et onglets.
   * Classes écrites en entier : Tailwind ne voit pas les classes construites dynamiquement.
   */
  filledIconClass?: string;
  /** Compteur affiché sur l'entrée. */
  count?: 'nonLus' | 'aVerifier';
  /** Présent dans la barre du bas mobile. Favoris reste dans le menu. */
  tab?: boolean;
};

export type NavCounts = {
  nonLus: number;
  aVerifier: number;
};

export function navItemCount(item: NavItem, counts: NavCounts): number {
  if (item.count === 'nonLus') return counts.nonLus;
  if (item.count === 'aVerifier') return counts.aVerifier;
  return 0;
}

/** Entrées de navigation partagées par la barre latérale (tablette, ordinateur) et les onglets mobile. */
export const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { href: '/', label: 'Accueil', icon: LayoutGrid, tab: true },
  {
    href: '/documents',
    label: 'Mes documents',
    shortLabel: 'Documents',
    icon: Folder,
    tab: true,
  },
  {
    href: '/non-lus',
    label: 'Non lus',
    icon: Inbox,
    count: 'nonLus',
    tab: true,
  },
  {
    href: '/a-verifier',
    label: 'À vérifier',
    icon: Clock,
    filledIconClass:
      'fill-current [&>path]:stroke-[var(--background-selected)]',
    count: 'aVerifier',
    tab: true,
  },
  { href: '/favoris', label: 'Favoris', icon: Star },
];

/** Onglets mobile : le quotidien. Favoris et Corbeille restent dans le tiroir. */
export const TAB_ITEMS = NAV_ITEMS.filter((item) => item.tab);

/**
 * Rail tablette : icône vers `/demarches`.
 * Ordinateur et tiroir : la section liste les Démarches en cours (voir `SidebarNav`).
 */
export const DEMARCHE_ITEM: NavItem = {
  href: '/demarches',
  label: 'Démarches',
  icon: Flag,
};

/** En bas de la barre latérale (maquette) ; sur mobile, dans le tiroir. */
export const CORBEILLE_ITEM: NavItem = {
  href: '/corbeille',
  label: 'Corbeille',
  icon: Trash2,
  filledIconClass:
    'fill-current [&>path:nth-child(-n+2)]:stroke-[var(--background-selected)]',
};

/** Icône pleine pour l'entrée active, contour sinon. */
export function navIconFillClass(item: NavItem, active: boolean): string {
  if (!active) return '';
  return item.filledIconClass ?? 'fill-current';
}

export { isNavItemActive } from '@/lib/nav-active';
