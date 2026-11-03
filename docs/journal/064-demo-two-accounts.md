# Tranche 064 — Démo publique + deux comptes figés

> **Métadonnées**  
> **Date** — 2026-11-03  
> **Branche** — `feat/demo-two-accounts`  
> **Issues** — [#101](https://github.com/Saybz/Ordo/issues/101)  
> **Références** — [`GLOSSARY.md`](../../GLOSSARY.md) · [`docs/ops/vps.md`](../ops/vps.md)

## En une phrase

La vitrine publique ouvre une démo seedée en un clic ; le compte perso reste derrière `/login-perso` ; l’inscription est fermée en prod et le jeu démo se réinitialise chaque nuit.

## Livré

- `User.role` (`perso` | `demo`) exposé dans `AuthUser` ; `POST /auth/demo` (throttle Redis) ; `AUTH_OPEN_REGISTER`.
- Garde API + UI : pas d’import / scanner / Boîte pour `demo`.
- Seed réaliste (Camille — logement, santé, admin) + `POST /internal/demo/reset` ; cron 03:10 UTC.
- Landing `/` (CTA « Essayer la démo ») ; `/login-perso` ; `/login` → `/`.

## Comment l’expliquer (oral)

« Sur le site, tu essaies Ordo sans créer de compte : tu tombes dans une bibliothèque fictive qui se remet à zéro chaque jour. Mon espace à moi est sur une autre URL, avec mon mot de passe. »

## Suite

- Déployer sur le VPS (env perso/démo, `ORDO_SEED_ON_BOOT=true`, migrate).
- Optionnel : Ollama sur le VPS pour peupler Demander / Notice LLM en démo.
