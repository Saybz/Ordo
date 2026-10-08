---
name: ordo-feature
description: >-
  Implemente une fonctionnalité Ordo en lisant le code, en proposant
  l'architecture, puis en avançant par petits pas vérifiés et explicables.
  À utiliser dès qu'on ajoute ou modifie une fonctionnalité, un écran, un
  endpoint, un modèle ou un traitement de fichier dans ce dépôt.
---

# Fonctionnalité Ordo

Ne code pas tant que l'architecture n'est pas validée.

## Avant d'écrire

1. Lis `CLAUDE.md`, les règles `.cursor/rules/`, et le code déjà concerné.
2. Propose les fichiers à créer ou modifier, les risques, et les tests.
3. Attends la validation.

## Pendant

- Un petit pas à la fois.
- Après chaque pas : fichiers touchés, commande lancée (`pnpm check` ou la partie utile), ce qui reste.
- Le web n'accède pas au stockage. Le modèle ne reçoit que des extraits déjà filtrés.

## Fin

Résume le pourquoi, pas seulement la liste des fichiers. Si le flux ne s'explique pas sans relire le code, le travail n'est pas fini.

Ensuite, rédige (ou mets à jour) une entrée dans `docs/journal/NNN-slug.md` : voix impersonnelle, français, structure du template dans `docs/journal/README.md`, liens Issues / commits / ADR. Mets à jour l'index du README du journal. Si `NOTION_TOKEN` et `NOTION_JOURNAL_PARENT_ID` sont dans `.env`, synchronise aussi vers Notion ; sinon rappelle le collage manuel.
