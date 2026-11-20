import { redirect } from 'next/navigation';

/** Ancienne entrée hub : la gestion vit dans Signer. */
export default function SignaturesRedirectPage() {
  redirect('/outils/signer');
}
