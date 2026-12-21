#!/usr/bin/env bash
# mantia/uygulama (Svelte 5 + TypeScript) derlenir, çıktısı uygulamanın taşıdığı www/ klasörüne konur.
# Uygulama canlı okumayı ve günlük yorumları https://mantia.vardan.systems sunucusundan alır; gök hesapları
# (doğum haritası, Ay evresi, Çin takvimi) ve yorum kütüphanesi pakette, telefonda çalışır.
set -euo pipefail
cd "$(dirname "$0")/.."
(
  cd ../uygulama
  [ -d node_modules ] || npm ci
  npm run build
)
rm -rf www && mkdir -p www
cp -R ../uygulama/dist/. www/
# Uygulamada servis çalışanı yok; yasal sayfalar tarayıcıda açılır (https://mantia.vardan.systems/privacy).
echo "www hazır: $(du -sh www | cut -f1)"
