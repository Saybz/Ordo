/** Un dossier ou un détail Document reste rattaché à « Mes documents ». */
export function isNavItemActive(href: string, pathname: string): boolean {
  if (href === '/') return pathname === '/';
  if (href === '/documents') {
    return pathname.startsWith('/documents') || pathname.startsWith('/folders');
  }
  if (href === '/demarches') {
    return pathname === '/demarches' || pathname.startsWith('/demarches/');
  }
  return pathname.startsWith(href);
}
