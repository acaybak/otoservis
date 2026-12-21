#!/usr/bin/env bash
# =============================================================================
# Her deploy'da calisir (elle veya GitHub Actions SSH ile).
# En yeni kodu cekip yigini yeniden derler/baslatir. Zero-downtime kadar yakin:
# once build, sonra eski container'i degistirir.
# =============================================================================
set -euo pipefail
cd "$(dirname "$0")"

echo ">> Kod guncelleniyor"
git fetch origin master
git reset --hard origin/master

echo ">> Build + up (api, caddy)"
docker compose up -d --build

echo ">> Gereksiz imajlar temizleniyor"
docker image prune -f

echo ">> Durum"
docker compose ps
curl -sS -o /dev/null -w "health HTTP: %{http_code}\n" http://127.0.0.1:3000/api/v1/health || true
