#!/usr/bin/env bash
# =============================================================================
# Oracle Always Free VM'de BIR KEZ calistirilir (Ubuntu 22.04/24.04 or Image).
# Docker + compose plugin kurar, depotoyu klonlar.
#   scp setup.sh ubuntu@<IP>:/tmp/ && ssh ubuntu@<IP> 'bash /tmp/setup.sh'
# =============================================================================
set -euo pipefail

echo ">> Paketler + Docker kuruluyor"
sudo apt-get update -y
sudo apt-get install -y docker.io docker-compose-v2 git

echo ">> Kullanici docker grubuna ekleniyor"
sudo usermod -aG docker "$USER"

echo ">> Depo hazirlaniyor"
if [ ! -d "$HOME/otoservis/.git" ]; then
  git clone https://github.com/acaybak/otoservis.git "$HOME/otoservis"
else
  ( cd "$HOME/otoservis" && git pull --ff-only origin master )
fi

cd "$HOME/otoservis/deploy/oracle"
if [ ! -f .env ]; then
  cp .env.example .env
  echo ">> .env olusturuldu. DOLDUR: Neon DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET, CORS_ORIGINS"
fi

echo
echo ">> HAZIR. Simdi:"
echo "   1) deploy/oracle/.env dosyasini duzenle (Neon baglanti + secret'ler)"
echo "   2) Caddyfile'daki domain'i kendine gore degistir (api.otoservisapp.com)"
echo "   3) bash deploy.sh"
echo
echo "NOT: Oracle'da 80/443/22 icin hem Security List (VCN) hem OS firewall acik olmali."
