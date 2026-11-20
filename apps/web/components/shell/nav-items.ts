import {
  Clock,
  Flag,
  Folder,
  LayoutGrid,
  Star,
  Trash2,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { NavInboxIcon, NavMailIcon } from '@/components/shell/nav-icons';

export type NavItem = {
  href: string;
  label: string;
  /** Libellé des onglets mobile, où la place manque. */
  shortLabel?: string;
  /** Lucide ou variante nav (corps avant motif, pour le fill actif). */
  icon: LucideIcon | typeof NavInboxIcon | typeof NavMailIcon;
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
    icon: NavInboxIcon,
    /** Plateau : trait du milieu = fond de l’entrée (peint après le corps). */
    filledIconClass:
      '[&>path]:fill-current [&>polyline]:fill-none [&>polyline]:stroke-[var(--background-selected)]',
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
  {
    href: '/outils',
    label: 'Outils',
    icon: Wrench,
  },
  {
    href: '/boite',
    label: 'Boîte mail',
    icon: NavMailIcon,
    /** Enveloppe : V du rabat = fond de l’entrée (peint après le corps). */
    filledIconClass:
      '[&>rect]:fill-current [&>path]:fill-none [&>path]:stroke-[var(--background-selected)]',
  },
];

/** Onglets mobile : le quotidien. Favoris, Outils, Boîte et Corbeille restent dans le tiroir / la sidebar. */
export const TAB_ITEMS = NAV_ITEMS.filter((item) => item.tab);

/** Masque Boîte pour le compte démo. */
export function navItemsForRole(
  role: 'perso' | 'demo' | undefined,
  items: ReadonlyArray<NavItem> = NAV_ITEMS,
): NavItem[] {
  if (role === 'demo') {
    return items.filter((item) => item.href !== '/boite');
  }
  return [...items];
}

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

/**
 * Titre affiché dans la top bar mobile (exact match — pas les fiches
 * Document / Folder / Démarche, qui gardent leur en-tête de page).
 */
const MOBILE_SHELL_TITLES: ReadonlyArray<{ path: string; title: string }> = [
  { path: '/', title: 'Accueil' },
  { path: '/documents', title: 'Mes documents' },
  { path: '/non-lus', title: 'Non lus' },
  { path: '/a-verifier', title: 'À vérifier' },
  { path: '/favoris', title: 'Favoris' },
  { path: '/outils', title: 'Outils' },
  { path: '/outils/signer', title: 'Signer' },
  { path: '/outils/compresser', title: 'Compresser' },
  { path: '/boite', title: 'Boîte mail' },
  { path: '/corbeille', title: 'Corbeille' },
  { path: '/demarches', title: 'Démarches' },
  { path: '/recents', title: 'Récents' },
  { path: '/a-ranger', title: 'À ranger' },
  { path: '/demander', title: 'Demander à Ordo' },
  { path: '/scanner', title: 'Scanner' },
];

export function mobileShellTitle(pathname: string): string | null {
  return (
    MOBILE_SHELL_TITLES.find((entry) => entry.path === pathname)?.title ?? null
  );
}

export { isNavItemActive } from '@/lib/nav-active';
