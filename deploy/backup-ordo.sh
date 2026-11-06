#!/usr/bin/env bash
# Dump Postgres + volume MinIO, chiffrement age (ou openssl), rétention locale.
# Usage (sur le VPS) :
#   sudo AGE_RECIPIENT=age1... ./deploy/backup-ordo.sh
#   # ou BACKUP_PASSPHRASE=... sans age
# Puis récupérer hors machine : scp ubuntu@VPS:/var/backups/ordo/*.age ~/Backups/ordo/
set -euo pipefail

ROOT="${ORDO_ROOT:-/opt/ordo}"
OUT="${BACKUP_DIR:-/var/backups/ordo}"
KEEP_DAYS="${BACKUP_KEEP_DAYS:-14}"
COMPOSE=(docker compose -f "$ROOT/docker-compose.prod.yml")
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
WORKDIR="$(mktemp -d)"
trap 'rm -rf "$WORKDIR"' EXIT

mkdir -p "$OUT"

echo "==> pg_dump"
"${COMPOSE[@]}" exec -T postgres \
  sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --format=custom' \
  >"$WORKDIR/pg-$STAMP.dump"

echo "==> minio volume"
VOL="$("${COMPOSE[@]}" volume ls -q | grep -E 'minio_data$' | head -n1 || true)"
if [[ -z "$VOL" ]]; then
  echo "Volume minio_data introuvable" >&2
  exit 1
fi
docker run --rm -v "$VOL:/data:ro" -v "$WORKDIR:/out" alpine:3.20 \
  tar czf "/out/minio-$STAMP.tar.gz" -C /data .

BUNDLE="$WORKDIR/ordo-backup-$STAMP.tar"
tar -cf "$BUNDLE" -C "$WORKDIR" "pg-$STAMP.dump" "minio-$STAMP.tar.gz"

encrypt_out() {
  local src="$1"
  local dest="$2"
  if command -v age >/dev/null 2>&1 && [[ -n "${AGE_RECIPIENT:-}" ]]; then
    age -r "$AGE_RECIPIENT" -o "$dest" "$src"
  elif [[ -n "${BACKUP_PASSPHRASE:-}" ]]; then
    openssl enc -aes-256-cbc -pbkdf2 -salt \
      -pass env:BACKUP_PASSPHRASE \
      -in "$src" -out "$dest"
  else
    echo "Définir AGE_RECIPIENT (age) ou BACKUP_PASSPHRASE (openssl)." >&2
    exit 1
  fi
}

if command -v age >/dev/null 2>&1 && [[ -n "${AGE_RECIPIENT:-}" ]]; then
  DEST="$OUT/ordo-backup-$STAMP.tar.age"
else
  DEST="$OUT/ordo-backup-$STAMP.tar.enc"
fi

encrypt_out "$BUNDLE" "$DEST"
chmod 600 "$DEST"
echo "==> écrit $DEST"

find "$OUT" -type f \( -name 'ordo-backup-*.tar.age' -o -name 'ordo-backup-*.tar.enc' \) \
  -mtime +"$KEEP_DAYS" -delete

echo "==> OK (rétention ${KEEP_DAYS} j)"
