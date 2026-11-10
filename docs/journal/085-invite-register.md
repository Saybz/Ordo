# Tranche 085 — Inscription privée par clé d’invitation

> **Métadonnées**  
> **Date** — 2026-11-10  
> **Branche** — `feat/invite-register`  
> **Issues** — polish hors ticket (accès amis)  
> **Références** — [ADR 002](../adr/002-auth-sessions-redis.md) · [`docs/ops/vps.md`](../ops/vps.md) · [`064-demo-two-accounts.md`](./064-demo-two-accounts.md)

## En une phrase

Des amis peuvent créer leur propre compte perso via `/register` + une clé partagée, sans ouvrir l’inscription publique.

## Contexte

La prod gardait `AUTH_OPEN_REGISTER=false` et un seul perso seedé. Pour 2–3 proches, il fallait un moyen de donner l’accès sans laisser n’importe qui s’inscrire, sans Sign-In Google, et sans créer les mots de passe à leur place.

## Livré

- **API** : `POST /auth/register` accepte une `invite` si elle correspond à `AUTH_REGISTER_INVITE` (comparaison timing-safe) ; plafond `AUTH_MAX_PERSO_USERS` sur les `role=perso` ; throttle Redis par IP ; `AUTH_OPEN_REGISTER=true` reste le mode local DIY.
- **Web** : page discrète `/register` (code, nom, email, mot de passe), hors landing ; `/login-perso` inchangé pour les connexions suivantes.
- **Ops** : variables documentées dans `.env.example`, `.env.production.example`, runbook VPS.

## Choix techniques

- Une clé partagée plutôt que des liens one-shot : suffisant pour quelques amis ; on retire ou on rotate la clé après inscription.
- Pas de Sign-In Google : l’auth Ordo reste email/mot de passe (ADR 002) ; OAuth Gmail reste réservé à la Boîte.
- Le plafond compte seulement les `perso` : le compte démo ne consomme pas de place.

## Comment l’expliquer (oral)

« Je te envoie le lien /register et un code. Tu choisis ton email et ton mot de passe ; ta bibliothèque est à toi. Ensuite tu te reconnectes sur login-perso. Quand tout le monde est inscrit, je retire le code du serveur. »

## Suite

- Sur le VPS : poser `AUTH_REGISTER_INVITE` + `AUTH_MAX_PERSO_USERS=5`, redeploy API, envoyer URL + clé.
- Optionnel plus tard : invites à usage unique si le cercle grandit.
