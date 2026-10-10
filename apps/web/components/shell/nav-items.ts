import { Clock, Folder, LayoutGrid, Star, type LucideIcon } from 'lucide-react';

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Affiche le compteur À vérifier. */
  counted?: boolean;
};

/** Entrées de navigation partagées par la barre latérale (tablette, ordinateur) et les onglets mobile. */
export const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { href: '/', label: 'Accueil', icon: LayoutGrid },
  { href: '/documents', label: 'Mes documents', icon: Folder },
  { href: '/favoris', label: 'Favoris', icon: Star },
  { href: '/a-verifier', label: 'À vérifier', icon: Clock, counted: true },
];

export { isNavItemActive } from '@/lib/nav-active';
