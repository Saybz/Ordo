#!/bin/sh
set -eu
# Cron quotidien 03:00 UTC — destruction Corbeille > 30 jours.
apk add --no-cache curl >/dev/null
printf '%s\n' \
  "0 3 * * * curl -fsS -X POST -H \"X-Ordo-Purge-Secret: ${PURGE_SECRET}\" http://api:3001/internal/corbeille/purge >> /var/log/ordo-purge.log 2>&1" \
  | crontab -
exec crond -f -l 8
