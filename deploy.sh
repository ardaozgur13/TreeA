#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
if [ ! -f .env ] || [ -L .env ]; then
    echo "Yayın için normal bir .env dosyası gerekli." >&2
    exit 1
fi
chmod 600 .env
[ "$(stat -c %a .env)" = 600 ] || exit 1
# Kod dosyaları container'larda root olmayan kullanıcıyla okunur: 077 ile çekilen dosya 600 olur ve
# api ile nginx açılamaz. Çekme 022 ile yapılır; .env yukarıda 600 kalır.
(umask 022 && git pull --ff-only)
docker compose build
docker compose up -d --remove-orphans
for attempt in $(seq 1 30); do
    if docker compose exec -T api python -c '
import json, sys, urllib.request
with urllib.request.urlopen("http://nginx:8080/api/health", timeout=5) as response:
    body = json.load(response)
sys.exit(0 if all(body.get(k) == "ok" for k in ("api", "db", "runner")) else 1)
' 2>/dev/null; then
        echo "API, veritabanı ve runner hazır."
        # Takım hesapları ve Ayşe/Mehmet şablonu; var olanı bozmaz.
        docker compose exec -T api python -m app.seed || {
            echo "Hesaplar ve demo şablonu kurulamadı. .env içindeki şifreleri kontrol edin." >&2
            exit 1
        }
        exit 0
    fi
    sleep 2
done
echo "Sağlık kontrolü zaman aşımına uğradı." >&2
exit 1
