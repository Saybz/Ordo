# Tranche 024 — Des Alertes nées de la lecture, les urgentes d'abord

> **Métadonnées**  
> **Date** — 2026-10-12  
> **Branche** — `feat/reading-alertes`  
> **Issues** — [#51](https://github.com/Saybz/Ordo/issues/51)  
> **Références** — [015-document-reading.md](./015-document-reading.md) · [GLOSSARY.md](../../GLOSSARY.md) (Alerte)

## En une phrase

Quand un Document devient prêt, l'API peut poser jusqu'à trois Alertes, et l'accueil montre les urgentes en premier.

## Contexte

« À votre attention » n'affichait que des Alertes créées à la main, toutes du même poids, les plus récentes d'abord. Une facture avec une date limite n'avait pas plus de place qu'une note. La maquette distingue déjà l'échéance (triangle rouge) du reste, plus discret.

## Livré

- Après une lecture utile, le Document reste « En analyse » le temps d'un appel au même modèle que « Demander à Ordo ». Le modèle ne reçoit que le titre et les pages déjà extraites. Il répond par des lignes `numéro | urgente | AAAA-MM-JJ | message` ou `numéro | a_noter | message`, ou par `aucune`. Une date illisible est ignorée, le message reste.
- `urgente` seulement pour une date limite ou une somme encore due. `a_noter` seulement pour un geste précis sans montant ni date (renouveler, envoyer une pièce, un rendez-vous). Une clause générale (pénalité de retard, garantie légale) est écartée, comme une page inconnue, un doublon ou une phrase qui juge le droit. Trois Alertes au plus.
- Réponse claire : les Alertes ouvertes de ce Document sont remplacées. Réponse illisible ou modèle en panne : elles restent, et le Document passe quand même à `prêt`.
- `GET /alertes` trie les urgentes de la date limite la plus proche à la plus lointaine, puis les « à noter ». L'accueil en montre trois. Le triangle rouge est réservé à l'urgente ; « à noter » a une icône info. Le compteur du menu est le nombre d'Alertes ouvertes.
- Les Alertes déjà en base, sans priorité connue, sont `a_noter`. Les Documents déjà prêts ne sont pas relus tout seuls.

## Vérification

- Tests : tri, remplacement limité au propriétaire, échec du modèle sans effacer, Document illisible sans appel.
- Compte Camille, trois Documents relus à la main : l'avis d'imposition et la facture d'électricité deviennent urgents (320 euros avant le 15 octobre, 86 euros avant le 15 avril). Le bail répond `aucune` : son Alerte ouverte précédente est retirée.

## Suite

- Relire les autres Documents déjà prêts, si on veut des Alertes sans attendre un nouvel import.
