# VPS Ordo — runbook

Machine cible : Ubuntu LTS (OVH VPS-2 class, ~4 vCPU / 8 Go), région **UE**.  
Stack app (Compose prod, Caddy, secrets) : issue [#95](https://github.com/Saybz/Ordo/issues/95) — pas encore dans le repo ; ce document couvre le **durcissement** déjà fait.

## Architecture (rappel hybride)

| | Phase 1 (maintenant) | Plus tard |
|---|---|---|
| App | Une stack Docker (web, api, postgres, redis, minio) | + stack démo isolée |
| LLM | Ollama sur le VPS (0 €/requête) | Démo : Groq + quota possible |
| Entrée | Caddy : 80/443 → web | `ordo.` + `demo.` |

## Interface

| Où | Pour quoi |
|---|---|
| Manager OVH | IP, reboot, console VNC d’urgence |
| Terminal Mac → `ssh user@IP` | Toute la config (apt, ufw, Docker) |
| Mot de passe compte OVH | **≠** mot de passe VPS |

User SSH typique : `ubuntu` (sinon `debian` / mail de livraison).

## Checklist durcissement

- [x] `apt` à jour + `unattended-upgrades`
- [x] Clé SSH (`ed25519`) ; test 2ᵉ session
- [x] `PermitRootLogin no` ; `PasswordAuthentication no` (souvent déjà dans `sshd_config.d/60-cloudimg-settings.conf`)
- [x] `ufw` : OpenSSH + 80 + 443
- [x] Docker Engine + Compose plugin
- [ ] fail2ban vérifié (`sudo fail2ban-client status sshd`)
- [ ] DNS `A ordo` → IP VPS
- [ ] Deploy Ordo (#95)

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

## Suite (#95)

Quand les Dockerfiles + `docker-compose.prod.yml` + Caddy + `.env.production.example` sont dans le repo :

1. Merger la promo `dev` → `main` (CI verte)
2. Sur le VPS : cloner / pull `main`, `.env` prod, `docker compose -f docker-compose.prod.yml up -d`
3. DNS `A` vers l’IP, HTTPS Let’s Encrypt via Caddy
4. Ollama (chat + `nomic-embed-text`) pour le mode hybride sans facture API

## Ne pas faire

- Installer Node / Postgres / Redis / MinIO sur l’hôte
- Exposer les ports data sur Internet
- Committer des secrets (`.env` reste local / sur le serveur seulement)
