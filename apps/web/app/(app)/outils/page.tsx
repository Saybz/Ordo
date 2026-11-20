'use client';

import Link from 'next/link';
import { FileSignature, Minimize2 } from 'lucide-react';
import { pageMeasure } from '@/lib/page-measure';

const tools = [
  {
    href: '/outils/signer',
    title: 'Signer',
    description:
      'Posez une Signature sur un PDF. Le résultat est un nouveau Document ; l’original reste intact.',
    icon: FileSignature,
  },
  {
    href: '/outils/compresser',
    title: 'Compresser',
    description:
      'Allégez un PDF (peu, moyen ou beaucoup). Nouveau Document, même Emplacement.',
    icon: Minimize2,
  },
] as const;

/** Hub Outils PDF — Signer et Compresser. */
export default function OutilsPage() {
  return (
    <div className={`${pageMeasure.list} flex flex-col gap-6 py-6`}>
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
          Outils
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Gestes sur un PDF qui produisent un nouveau Document. Pas de LLM.
        </p>
      </header>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <li key={tool.href} className="min-w-0">
              <Link
                href={tool.href}
                className="flex h-full flex-col gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-4 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--background-subtle)] sm:p-5"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--background-subtle)] text-[var(--text-primary)]">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-base font-medium text-[var(--text-primary)]">
                    {tool.title}
                  </span>
                  <span className="text-sm text-[var(--text-secondary)]">
                    {tool.description}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
