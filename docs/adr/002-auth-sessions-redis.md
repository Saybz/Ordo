# ADR 002 — Auth email/mot de passe et sessions Redis

Ordo a besoin d'un User propriétaire dès la première tranche données. On authentifie par email + mot de passe (self-register, sans vérification d'email en MVP) et on garde la session côté serveur dans Redis, exposée au client par un cookie HTTP-only. JWT stateless et magic link ont été écartés : logout/révocation plus simples avec un store Redis déjà prévu dans Docker, et un mot de passe reste utilisable en démo locale sans dépendance email.
