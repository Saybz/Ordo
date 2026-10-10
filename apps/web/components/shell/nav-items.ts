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
  { href: '/a-verifier', label: 'À vérifier', icon: Clock, counted: true },
];

/** En bas de la barre latérale (maquette) ; sur mobile, dans le menu de l'avatar. */
export const CORBEILLE_ITEM: NavItem = {
  href: '/corbeille',
  label: 'Corbeille',
  icon: Trash2,
};

export { isNavItemActive } from '@/lib/nav-active';
