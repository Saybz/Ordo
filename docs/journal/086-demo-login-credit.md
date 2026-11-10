# Tranche 086 — Connexion depuis la démo et crédit auteur

> **Métadonnées**  
> **Date** — 2026-11-10  
> **Branche** — `fix/demo-login-credit`  
> **Issues** — polish hors ticket (PWA / session démo)  
> **Références** — [`085-invite-register.md`](./085-invite-register.md) · landing · `/login-perso` · `/register`

## En une phrase

Quand la session démo expire sur la PWA, on peut se reconnecter sans réinstaller l’icône ; la vitrine cite l’auteur.

## Contexte

La démo a un TTL court. Sur l’écran d’accueil iOS/Android, la session tombe et l’app rouvre la landing sans moyen évident de rejoindre un compte perso — il fallait supprimer puis réajouter l’icône. Les pages login/register ne disaient pas clairement que l’inscription reste sur invitation.

## Livré

- Landing : lien **Se connecter** → `/login-perso` ; crédit **Réalisé par Shailash Bhati** (lien `shailashbhati.fr`).
- Bandeau mode démo : lien **Se connecter**.
- Login / register : mention « accès limité » + clé d’invitation ; liens croisés compte existant / créer un compte.

## Comment l’expliquer (oral)

« Si la démo se coupe sur le téléphone, tu retombes sur l’accueil Ordo : Se connecter est juste sous Essayer la démo. Pareil depuis le bandeau jaune en démo. »

## Suite

- Optionnel : allonger le TTL session perso vs démo (déjà distinct) ou message toast à l’expiration.
