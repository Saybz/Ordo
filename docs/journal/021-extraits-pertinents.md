# Tranche 021 — Ne montrer que les extraits qui répondent

> **Métadonnées**  
> **Date** — 2026-10-11  
> **Issues** — [#46](https://github.com/Saybz/Ordo/issues/46)  
> **Références** — [020-demander-ordo.md](./020-demander-ordo.md) · [GLOSSARY.md](../../GLOSSARY.md) (Demander à Ordo)

## En une phrase

« Demander à Ordo » n'affiche plus un passage trouvé par un mot ambigu si le modèle dit qu'il ne répond pas à la question.

## Contexte

« médical » cherche aussi « bilan », pour retrouver un compte-rendu qui n'écrit pas le mot « médical ». Un avis d'imposition qui contient « bilan » remonte alors avec les documents de santé. Le modèle voit déjà ces extraits et sait les distinguer. La page montrait pourtant toute la liste, parce que les sources renvoyées étaient exactement celles envoyées au modèle.

Retirer « bilan » de la liste aurait fait disparaître le compte-rendu. Une règle par mot ambigu se reproduirait au suivant. Les embeddings classeraient par le sens, mais ils indexent chaque page : ce n'est pas le coût de ce faux ami.

## Livré

- Le prompt se termine par une consigne : une dernière ligne `Extraits : 1, 3`, seulement les numéros qui répondent. Le texte ne parle pas des autres.
- `keepRelevantExcerpts` retire cette ligne. Il ne garde que ces passages, dans l'ordre d'origine, et renumérote les citations `[n]` pour qu'elles correspondent aux cartes.
- Ligne absente, ou numéro hors liste : comportement précédent, tous les passages restent. Modèle en erreur : `answer` null et tous les passages, comme avant.
- Le modèle ne reçoit toujours pas de nouveau document. Il écarte parmi six extraits au plus.

## Choix

Parser des identifiants de documents dans la prose resterait fragile. Ici les numéros sont ceux que l'API a posés. Une citation `[2]` dans une phrase du genre « l'avis n'est pas médical » ne suffit pas à garder le passage : seule la ligne `Extraits :` décide. Si le modèle écrit quand même la phrase, la citation retirée laisse la phrase ; la consigne lui demande de ne pas l'écrire.

## Vérification

- Tests : ligne absente, numéros renumérotés, ligne vide, numéro inexistant, branchement dans `AskService`.
- Compte fictif de Camille : « documents médicaux » ne renvoie pas les avis d'imposition.

## Suite

- Embeddings en secours : [022-embeddings-ask.md](./022-embeddings-ask.md).
