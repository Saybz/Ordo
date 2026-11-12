# Backups Ordo (prod)

Objectif : copie **chiffrée** de Postgres + fichiers MinIO, récupérable **hors VPS**.

## Prérequis

- Script : `deploy/backup-ordo.sh` (sur le serveur, dans `/opt/ordo`).
- Chiffrement : **age** (recommandé) ou `openssl` + phrase secrète.
- Dossier local serveur : `/var/backups/ordo` (mode `700`, fichiers `600`).

### Clé age (une fois, sur le Mac)

```bash
brew install age
age-keygen -o ~/Backups/ordo-age.key          # privé — ne quitte pas le Mac
grep 'public key:' ~/Backups/ordo-age.key     # → age1...
```

Sur le VPS, stocker seulement le **destinataire public** :

```bash
# /etc/ordo/backup.env (root:root 600)
AGE_RECIPIENT=age1...
```

## Cron quotidien (03:40 UTC, après purge / reset démo)

```bash
sudo mkdir -p /var/backups/ordo /etc/ordo
sudo chmod 700 /var/backups/ordo
# éditer /etc/ordo/backup.env (AGE_RECIPIENT=...)
sudo tee /etc/cron.d/ordo-backup <<'EOF'
40 3 * * * root set -a; . /etc/ordo/backup.env; set +a; /opt/ordo/deploy/backup-ordo.sh >>/var/log/ordo-backup.log 2>&1
EOF
sudo chmod +x /opt/ordo/deploy/backup-ordo.sh
```

Sans age : `BACKUP_PASSPHRASE=...` dans `/etc/ordo/backup.env` (openssl AES-256).

## Récupérer hors machine

`/var/backups/ordo` est `root:700` : `scp` direct échoue. Exporter via un dossier temporaire lisible :

```bash
# Sur le VPS
sudo bash -lc 'mkdir -p /tmp/ordo-bak-export && cp -a /var/backups/ordo/ordo-backup-YYYYMMDDT*.tar.age /tmp/ordo-bak-export/ && chown ubuntu:ubuntu /tmp/ordo-bak-export/*'

# Sur le Mac
mkdir -p ~/Backups/ordo
scp ubuntu@IP_VPS:/tmp/ordo-bak-export/\*.tar.age ~/Backups/ordo/
ssh ubuntu@IP_VPS 'sudo rm -rf /tmp/ordo-bak-export'
```

Rétention serveur : 14 jours (`BACKUP_KEEP_DAYS`). Garder aussi des copies sur le Mac / disque externe (clé privée age : `~/Backups/ordo-age.key`, ne quitte pas le Mac).

Vérifier une fois : `age -d -i ~/Backups/ordo-age.key -o /tmp/b.tar … && tar tf /tmp/b.tar` (attendu : `pg-….dump` + `minio-….tar.gz`).

## Restaurer (disaster)

```bash
age -d -i ~/Backups/ordo-age.key -o bundle.tar ordo-backup-….tar.age
tar xf bundle.tar
# Postgres : docker compose exec -T postgres pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean < pg-….dump
# MinIO : restaurer le tar dans le volume (arrêt api/web, tar dans le volume, restart)
```

Tester une restauration une fois après la première sauvegarde réussie.
