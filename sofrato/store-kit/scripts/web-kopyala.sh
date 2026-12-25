#!/usr/bin/env bash
# sofrato/uygulama (Svelte 5 + TypeScript) derlenir, çıktısı uygulamanın taşıdığı www/ klasörüne konur.
# Uygulama canlı dersi ve tarif listesini https://sofrato.vardan.systems sunucusundan alır;
# pakete gömülü tarif listesi (sofrato/web/tarifler.json) yalnız bağlantı yokken gösterilen yedektir.
set -euo pipefail
cd "$(dirname "$0")/.."
(
  cd ../uygulama
  [ -d node_modules ] || npm ci
  npm run build
)
rm -rf www && mkdir -p www
cp -R ../uygulama/dist/. www/
# Uygulamada servis çalışanı yok; yasal sayfalar tarayıcıda açılır (https://sofrato.vardan.systems/gizlilik).
echo "www hazır: $(du -sh www | cut -f1)"
