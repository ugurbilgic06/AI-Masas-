#!/usr/bin/env bash
# enstruman/uygulama (Svelte 5 + TypeScript) derlenir, çıktısı uygulamanın taşıdığı www/ klasörüne konur.
# Uygulama canlı dersi ve kataloğu https://enstruman.vardan.systems sunucusundan alır;
# pakete gömülü katalog ve dersler (enstruman/web/*.json) yalnız bağlantı yokken kullanılan yedektir.
set -euo pipefail
cd "$(dirname "$0")/.."
(
  cd ../uygulama
  [ -d node_modules ] || npm ci
  npm run build
)
rm -rf www && mkdir -p www
cp -R ../uygulama/dist/. www/
# Uygulamada servis çalışanı yok; yasal sayfalar tarayıcıda açılır (https://enstruman.vardan.systems).
echo "www hazır: $(du -sh www | cut -f1)"
