# Tranche 004 — Auth email/mot de passe et sessions Redis

> **Métadonnées**  
> **Date** — 2026-10-08  
> **Branche** — `feat/auth-redis-sessions`  
> **Issues** — [#3](https://github.com/Saybz/Ordo/issues/3)  
> **Références** — [ADR 002](../adr/002-auth-sessions-redis.md) · [GLOSSARY.md](../../GLOSSARY.md) · suite de [#2](https://github.com/Saybz/Ordo/issues/2)

## En une phrase

L’API authentifie un User par email et mot de passe (argon2), ouvre une session Redis exposée par un cookie HTTP-only, et expose register / login / logout / me — sans UI web.

## Contexte

Prisma pose déjà le propriétaire (`User`). Sans session, aucun endpoint métier ne peut isoler les Documents. ADR 002 fixe Redis + cookie plutôt que JWT : révocation et TTL glissant simples avec le Compose déjà là.

## Livré

- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- Hash **argon2** ; réponses `AuthUser` sans `passwordHash`
- Cookie `ordo_session` HTTP-only, SameSite=Lax ; TTL 7 jours glissant (touch Redis)
- `SessionsModule` (ioredis) + `AuthModule` + `SessionGuard` + `ValidationPipe` global
- CORS `WEB_ORIGIN` (défaut `http://localhost:3000`) avec `credentials: true`
- Contrats dans `@ordo/shared-types` ; variables dans `.env.example`
- Tests unitaires Auth / Sessions / Guard (mocks) ; couverture API ≥ 80 %
- `pnpm check` vert

### Volontairement absent

UI login Next, OAuth, vérif email, e2e Compose Redis en CI.

## Choix techniques

### Session serveur Redis

Clé `session:<id>` → `userId`, `EX` 7 jours, rafraîchi à chaque `/me` (et futurs guards).  
**Écarté** — JWT stateless (logout/révocation plus pénibles).

### argon2

Aligné sur le choix produit « sécurité d’abord » pour le hash.  
**Écarté** — bcrypt (acceptable, moins coûteux face au GPU).

### ValidationPipe global

DTOs `class-validator` au bord HTTP ; le service ne reçoit que des entrées déjà filtrées.

### Tests unitaires, pas e2e CI

La CI n’embarque pas encore Postgres/Redis. Les mocks couvrent hash, cookie/session, absence de hash en réponse. L’e2e Compose reste une tranche CI ultérieure.

## Problèmes rencontrés

- Couverture initiale < 80 % (contrôleur non testé) → specs contrôleur + branches guard/service
- Export `auth.ts` séparé cassait les tests Node strip-types de `shared-types` → types auth dans `index.ts`

## Pitch oral (entretien)

> Une fois le User en Postgres, on branche l’auth : argon2, session Redis, cookie HTTP-only. Register et login ouvrent la session ; me la glisse ; logout la révoque. Le web n’aura jamais le hash ni la clé Redis — seulement le cookie. Ensuite on peut protéger les endpoints Document/Folder avec le même SessionGuard.

## Suite

- PR vers `dev` avec `Closes #3`
- UI login web (follow-up)
- CRUD Folder (#4) derrière le guard
- Job e2e Compose en CI quand l’auth est stable
