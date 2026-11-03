#!/bin/sh
set -eu
cd /app/apps/api
echo "Prisma migrate deploy…"
# Binaire local : évite corepack/pnpm (HOME système, téléchargements) en prod.
if [ -x ./node_modules/.bin/prisma ]; then
  ./node_modules/.bin/prisma migrate deploy
elif [ -x ../../node_modules/.bin/prisma ]; then
  ../../node_modules/.bin/prisma migrate deploy
else
  echo "prisma CLI introuvable sous node_modules" >&2
  exit 1
fi
echo "Démarrage API…"
exec node dist/main.js
