'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { parseReturnTo } from '@/lib/nav-return';

type NavBackLinkProps = {
  /** Lien si aucun `?from=` sûr. */
  fallbackHref: string;
  /** Libellé du fallback (ex. Documents, Document). */
  fallbackLabel: string;
  /** Préfixe flèche (pages Comparaison / Démarche). */
  arrow?: boolean;
  className?: string;
};

/** Lien de retour : `?from=` allowlisté, sinon le fallback de la page. */
export function NavBackLink({
  fallbackHref,
  fallbackLabel,
  arrow = false,
  className = 'hover:text-[var(--text-brand)]',
}: NavBackLinkProps) {
  const searchParams = useSearchParams();
  const from = parseReturnTo(searchParams.get('from'));
  const href = from?.href ?? fallbackHref;
  const label = from?.label ?? fallbackLabel;
  return (
    <Link href={href} className={className}>
      {arrow ? `← ${label}` : label}
    </Link>
  );
}
