# Tranche 082 — UX limitation démo (Ask mobile)

> **Métadonnées**  
> **Date** — 2026-11-06  
> **Branche** — (locale)  
> **Références** — [`081-demo-llm-ip-throttle.md`](./081-demo-llm-ip-throttle.md)

## En une phrase

Quand la démo borne Ask / Comparer, l’UI explique que c’est une **limitation**, avec délai restant — y compris dans la feuille Demander ouverte depuis la barre flottante mobile.

## Contexte

Les 429 démo renvoyaient un message rouge d’erreur. Sur mobile, Demander part de la barre basse puis ouvre une feuille : il fallait le même message rassurant à ces deux endroits, plus un hint avant le blocage.

## Livré

- API : corps `429` avec `code` (`demo_llm_ip` | `demo_llm_daily`) + `retryAfterSeconds` (TTL Redis ou minuit UTC).
- Web : `ApiError` enrichi ; `DemoLimitNotice` (compte à rebours, ton info) dans Ask (session / feuille) et Comparer.
- Hint démo au-dessus du champ : barre flottante mobile, feuille inline, page `/demander`.

## Comment l’expliquer (oral)

« Si tu tapes trop vite en démo, Ordo te dit clairement que c’est la limite de la vitrine, pas un plantage, et combien de secondes attendre — même depuis le Demander en bas de l’écran. »

## Suite

- Promo + redeploy ; variables IP déjà optionnelles sur le VPS.
