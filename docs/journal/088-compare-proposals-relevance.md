# Tranche 088 — Propositions Comparer plus pertinentes

> **Métadonnées**  
> **Date** — 2026-11-11  
> **Branche** — travail local (avec 087)  
> **Issues** — polish hors ticket  
> **Références** — [`084-compare-proposals.md`](./084-compare-proposals.md) · [`087-compare-gpt-oss-empty.md`](./087-compare-gpt-oss-empty.md)

## En une phrase

Les cartes « À comparer » s’appuient sur des faits et le dossier, affichent une raison concrète, et n’apparaissent que s’il y a un partenaire clairement meilleur.

## Contexte

Après le correctif gpt-oss et le rejet du seul « même type récent », les faux positifs restaient possibles (deux Attestations qui ne partagent que le mot du type ; une ancre écartée se rattachait à un autre partenaire).

## Livré

- **Faits** : boost émetteur, adresse, référence, période.
- **Types** : égalité ou paires compatibles (Bail/Avenant, Devis/Facture…) ; types larges → signal fort obligatoire.
- **Lieu** : bonus même Folder ; bonus Démarche aussi sur l’accueil (pas seulement la fiche filtrée).
- **Marge** : pas de carte si le 2ᵉ partenaire est trop proche du 1ᵉʳ.
- **Raison** : phrase avec détail (EDF, adresse…).
- **Écarter** : paire ~90 j ; ancre ~14 j (clé Redis dédiée).

## Comment l’expliquer (oral)

« On ne propose plus deux factures au hasard : il faut le même émetteur, la même adresse, le même dossier — et on te le dit sur la carte. Si deux vieux devis se valent, on attend. »

## Suite

- PR vers `dev` avec 087 + 088 ; rebuild API VPS.
- Plus tard : types Notice plus fins à la source (Facture énergie vs magasin).
