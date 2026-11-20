# VPS Ordo — runbook

Machine cible : Ubuntu LTS (OVH VPS-2 class, ~4 vCPU / 8 Go), région **UE**.  
Stack app (Compose prod, Caddy, secrets) : issue [#95](https://github.com/Saybz/Ordo/issues/95) — pas encore dans le repo ; ce document couvre le **durcissement** déjà fait.

## Architecture (rappel hybride)

|        | Phase 1 (maintenant)                                | Plus tard                    |
| ------ | --------------------------------------------------- | ---------------------------- |
| App    | Une stack Docker (web, api, postgres, redis, minio) | + stack démo isolée          |
| LLM    | Ollama sur le VPS (0 €/requête)                     | Démo : Groq + quota possible |
| Entrée | Caddy : 80/443 → web                                | `ordo.` + `demo.`            |

## Interface

| Où                           | Pour quoi                          |
| ---------------------------- | ---------------------------------- |
| Manager OVH                  | IP, reboot, console VNC d’urgence  |
| Terminal Mac → `ssh user@IP` | Toute la config (apt, ufw, Docker) |
| Mot de passe compte OVH      | **≠** mot de passe VPS             |

User SSH typique : `ubuntu` (sinon `debian` / mail de livraison).

## Checklist durcissement

- [x] `apt` à jour + `unattended-upgrades`
- [x] Clé SSH (`ed25519`) ; test 2ᵉ session
- [x] `PermitRootLogin no` ; `PasswordAuthentication no` (souvent déjà dans `sshd_config.d/60-cloudimg-settings.conf`)
- [x] `ufw` : OpenSSH + 80 + 443
- [x] Docker Engine + Compose plugin
- [x] fail2ban actif (`sshd` jail ; `sudo fail2ban-client status sshd`)
- [x] DNS `A ordo` → IP VPS
- [x] Deploy Ordo (#95)
- [x] Comptes figés + seed démo (`ORDO_*`, `AUTH_OPEN_REGISTER=false`)
- [x] Démo : TTL session court + quota LLM + écritures structurelles bloquées
- [ ] 2ᵉ clé SSH dans `authorized_keys` (voir ci-dessous)
- [x] Backup chiffré quotidien sur VPS (`docs/ops/backup.md` : cron 03:40 UTC, age) — **garder aussi des copies hors machine** (`scp` → Mac / disque)

## Commandes (ordre)

### 1. Première connexion

```bash
ssh ubuntu@IP_DU_VPS
```

Premier login OVH : changement de **mot de passe VPS** (pas le compte Manager). Choisir un secret long (≥ 16), le stocker dans un gestionnaire de mots de passe.

### 2. Système

```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y curl ca-certificates gnupg ufw fail2ban unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades   # Yes
```

Si le MOTD dit `System restart required` :

```bash
sudo reboot
# attendre 30–60 s, puis ssh à nouveau
```

### 3. Clé SSH (depuis le Mac)

```bash
ls ~/.ssh/id_ed25519.pub || ssh-keygen -t ed25519 -C "ordo-vps"
ssh-copy-id -i ~/.ssh/id_ed25519.pub ubuntu@IP_DU_VPS
# Nouvel onglet : vérifier connexion sans mot de passe VPS
ssh ubuntu@IP_DU_VPS
```

### 4. SSH durci (sur le VPS)

Dans `/etc/ssh/sshd_config` (et overrides `sshd_config.d/` si besoin) :

```
PermitRootLogin no
PubkeyAuthentication yes
PasswordAuthentication no
```

```bash
grep -r PasswordAuthentication /etc/ssh/sshd_config.d/
sudo systemctl reload ssh
# Retester depuis un nouvel onglet Mac avant de fermer l’ancienne session
```

### 5. Pare-feu

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

Attendu : `Status: active`, règles OpenSSH / 80 / 443 (et v6).  
**Ne pas** ouvrir 3000, 3001, 5432, 6379, 9000.

### 6. Docker

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"
# exit + nouvelle session SSH
docker version
docker compose version
```

### 7. Fail2ban (contrôle)

```bash
sudo systemctl enable --now fail2ban
sudo fail2ban-client status sshd
```

## Premier déploiement (#95)

Fichiers dans le repo : `apps/*/Dockerfile`, `docker-compose.prod.yml`, `deploy/Caddyfile`, `.env.production.example`.  
L’image API embarque **Ghostscript** (`gs`) pour Compresser (ADR 007) ; rebuild requis après ajout du paquet.

### DNS

Enregistrement **A** : `ORDO_DOMAIN` (ex. `ordo.tondomaine.fr`) → IPv4 du VPS.  
Vérifier : `dig +short ordo.tondomaine.fr A`

### Sur le VPS

```bash
# Prérequis : git (sudo apt install -y git)
sudo mkdir -p /opt/ordo && sudo chown "$USER:$USER" /opt/ordo
cd /opt/ordo
git clone https://github.com/Saybz/Ordo.git .
git checkout main   # ou dev tant que la promo n’est pas mergée
git pull --ff-only

cp .env.production.example .env
nano .env   # ORDO_DOMAIN, WEB_ORIGIN=https://…, mots de passe longs, PURGE_SECRET

docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f api   # migrate + listen
```

Attendu : Caddy obtient un certificat Let’s Encrypt ; https://ORDO_DOMAIN répond ; `/ordo-api/health` via le site → `{"status":"ok"}`.

### Comptes (démo + perso + amis invités)

Dans `.env` sur le VPS (voir `.env.production.example`) :

```bash
AUTH_OPEN_REGISTER=false
# openssl rand -base64 24 → coller ici ; retirer ou rotator une fois les amis inscrits
AUTH_REGISTER_INVITE=…
AUTH_MAX_PERSO_USERS=5      # toi + quelques amis (role=perso uniquement)
ORDO_SEED_ON_BOOT=true
ORDO_DEMO_EMAIL=demo@ordo.local
ORDO_PERSO_EMAIL=…          # votre email
ORDO_PERSO_PASSWORD=…       # secret long
```

Au démarrage API (`ORDO_SEED_ON_BOOT=true`) : crée/maj le compte perso, wipe+seed le compte démo.  
Cron 03:10 UTC : `POST /internal/demo/reset` (même header `X-Ordo-Purge-Secret`).

Inscription amie : envoyer hors bande `https://ORDO_DOMAIN/register` + la clé ; ensuite `/login-perso`.  
Sans clé (ou plafond atteint) : `POST /auth/register` reste fermé. Pas de lien depuis la vitrine.

- Vitrine publique : `https://ORDO_DOMAIN/` → **Essayer la démo**
- Compte perso (non lié) : `https://ORDO_DOMAIN/login-perso`
- Invitation (non liée) : `https://ORDO_DOMAIN/register`

### Mises à jour suivantes

```bash
cd /opt/ordo
git pull --ff-only
docker compose -f docker-compose.prod.yml up -d --build
```

### Ollama (hybride, après le premier up)

Sur l’hôte (pas dans Compose pour l’instant) :

```bash
curl -fsSL https://ollama.com/install.sh | sh
ollama pull qwen2.5:7b
ollama pull nomic-embed-text
# Faire écouter Ollama sur le bridge Docker si besoin (ORDO_LLM_BASE_URL=http://172.17.0.1:11434/v1)
```

Renseigner `ORDO_LLM_*` / `ORDO_EMBEDDING_*` dans `.env`, puis `docker compose -f docker-compose.prod.yml up -d api`.

### Backup chiffré

Voir [`docs/ops/backup.md`](./backup.md) : `deploy/backup-ordo.sh` + age + cron + `scp` hors machine.  
Snapshot OVH en complément, pas en remplacement.

### 2ᵉ clé SSH (accès de secours)

Sur un second appareil (ou une clé de secours stockée hors ligne) :

```bash
ssh-keygen -t ed25519 -f ~/.ssh/ordo_vps_backup -C "ordo-vps-backup"
ssh-copy-id -i ~/.ssh/ordo_vps_backup.pub ubuntu@IP_DU_VPS
# Vérifier une connexion avec -i ~/.ssh/ordo_vps_backup avant de ranger la clé
```

Garder **au moins deux** lignes dans `~/.ssh/authorized_keys` sur le VPS.

### Rotation `PURGE_SECRET`

Utilisé par le cron Corbeille + reset démo (`X-Ordo-Purge-Secret`).

```bash
cd /opt/ordo
NEW=$(openssl rand -hex 32)
# remplacer PURGE_SECRET=… dans .env (ne pas committer)
docker compose -f docker-compose.prod.yml up -d api purge
# vérifier le cron /etc qui POST /internal/… avec le nouveau secret
```

### Démo (garde-fous prod)

| Contrôle                     | Valeur typique                       |
| ---------------------------- | ------------------------------------ |
| `DEMO_SESSION_TTL_SECONDS`   | `7200` (2 h)                         |
| `DEMO_LLM_DAILY_LIMIT`       | `40` (Ask + Comparer / jour)         |
| `DEMO_LLM_IP_LIMIT`          | `8` (Ask + Comparer / IP / fenêtre)  |
| `DEMO_LLM_IP_WINDOW_SECONDS` | `60`                                 |
| Mutations bibliothèque       | interdites (`assertDemoAllowsWrite`) |
| Import / Boîte / Scanner     | déjà interdits                       |

Perso : `SESSION_TTL_SECONDS` (ex. 7 j), `/login-perso`.

## Ne pas faire

- Installer Node / Postgres / Redis / MinIO sur l’hôte (hors Ollama optionnel)
- Exposer les ports data sur Internet
- Committer des secrets (`.env` reste local / sur le serveur seulement)
- Une seule clé SSH sans secours
