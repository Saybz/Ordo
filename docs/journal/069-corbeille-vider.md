# Tranche 069 — Vider la Corbeille

> **Métadonnées**  
> **Date** — 2026-11-03  
> **Branche** — `feat/corbeille-vider`  
> **Références** — ADR 003 · [#24](https://github.com/Saybz/Ordo/issues/24)

## En une phrase

Le User peut détruire définitivement toute sa Corbeille tout de suite, sans attendre les 30 jours du job d’ops.

## Livré

- `POST /corbeille/vider` (session) : octets MinIO + lignes Document du propriétaire.
- Écran Corbeille : bouton **Vider la Corbeille** + confirmation irréversible.
- La purge ops `internal/corbeille/purge` (secret) reste pour l’expiration 30 j.

## Doublons (cadrage, hors code)

Un doublon n’est détecté que si l’empreinte binaire est **identique**. Une facture au même nom avec un prix différent n’est pas un doublon : elle s’importe. Pas d’esquive « quasi-similaire » en V1.

## Comment l’expliquer (oral)

« La Corbeille garde 30 jours. Si tu veux tout effacer maintenant, Vider demande confirmation puis détruit pour de bon — plus de Restaurer. »
