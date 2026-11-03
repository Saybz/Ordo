#!/bin/sh
set -eu
cd /app/apps/api
echo "Prisma migrate deploy…"
pnpm exec prisma migrate deploy
echo "Démarrage API…"
exec node dist/main.js
