#!/usr/bin/env bash
# baslat.sh'in açtığı süreçleri kapatır (yalnız bu düzenin komut satırlarıyla eşleşenler).
# wrangler kapanırken kendi workerd süreçlerini de kapatır; 8787'deki kalırsa o da kapatılır.
for k in "wrangler dev --port 8787" "sahte-model.mjs" "sahte-rc.mjs" "http.server 8788" "vite --host 127.0.0.1 --port 5173"; do
  pkill -f -- "$k" && echo "kapandı: $k" || true
done
sleep 2
pkill -f -- "socket-addr=entry=localhost:8787" && echo "kapandı: workerd 8787" || true
