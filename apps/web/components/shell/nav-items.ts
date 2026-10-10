import {
  Clock,
  Folder,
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
  /** Affiche le compteur À vérifier. */
  counted?: boolean;
};

/** Entrées de navigation partagées par la barre latérale (tablette, ordinateur) et les onglets mobile. */
export const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { href: '/', label: 'Accueil', icon: LayoutGrid },
  {
    href: '/documents',
    label: 'Mes documents',
    shortLabel: 'Documents',
    icon: Folder,
  },
  { href: '/favoris', label: 'Favoris', icon: Star },
  {
    href: '/a-verifier',
    label: 'À vérifier',
    icon: Clock,
    filledIconClass:
      'fill-current [&>path]:stroke-[var(--background-selected)]',
    counted: true,
  },
];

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
