# Tranche 081 — Proposer Comparer (type, contexte, temporalité)

> **Métadonnées**  
> **Date** — 2026-11-09  
> **Branche** — `polish/compare-proposals`  
> **Issues** — polish hors ticket  
> **Références** — [`docs/design/components.md`](../design/components.md) (Comparaison) · [`031-comparaison-api.md`](./031-comparaison-api.md) · [`066-demo-compare-pair.md`](./066-demo-compare-pair.md)

## En une phrase

Quand un nouveau devis (ou tout Document du même type) arrive, Ordo propose de le comparer à un voisin déjà prêt, sur l’accueil et dans la Démarche, sans relancer le modèle.

## Contexte

Comparer existait déjà (fiche → picker → lecture ponctuelle). Rien ne signalait qu’un second papier du même genre venait d’arriver : deux devis mutuelle, un avenant et son bail. L’utilisateur devait s’en souvenir et ouvrir le picker. Le matching doit rester explicable : même type Notice, fenêtre temporelle, proximité de titre / résumé / émetteur, bonus si les deux sont dans une Démarche.

## Livré

- **Matching** (`matchCompareProposals`) : ancre = Notice récente ; partenaire = même type, écart ≤ 90 j, score (type, gap, titre, résumé, émetteur) ; seuil un peu plus bas dans une Démarche ; max 3 paires ; déterministe, pas de LLM.
- **API** : `GET /comparisons/proposals` (option `demarcheId`) · `POST /comparisons/proposals/ecarter` (paire en Redis ~90 j). Contrats dans `shared-types`.
- **Web** : carte AI **À comparer** (raison, deux titres, Comparer, Écarter) ; accueil (2 max, après À ranger) ; fiche Démarche (filtrée).

## Choix techniques

- Calcul à la demande sur les Notices du User, pas de table de propositions : le stock est petit, l’écartement Redis suffit.
- Le web ne score pas : il affiche ce que l’API renvoie (`reason`, `href`).
- Même geste Comparer qu’aujourd’hui (URL existante) : la proposition n’ajoute pas de pipeline LLM.

## Comment l’expliquer (oral)

« Tu importes un second devis. Sur l’accueil, Ordo dit : ce devis ressemble à celui de la semaine dernière, tu veux comparer ? Un clic ouvre la vue d’écarts ; Écarter le range pour trois mois. »

## Suite

- Affiner les seuils / libellés de raison avec de vrais dossiers.
- Éventuellement une pastille sur la fiche Document si une paire l’implique.
