#!/usr/bin/env bash
# atolyem/web klasörünü uygulamanın taşıdığı www/ klasörüne kopyalar.
# Uygulama canlı dersi ve proje listesini https://atolyem.vardan.systems sunucusundan alır;
# buradaki projeler.json yalnız bağlantı yokken gösterilen yedektir.
set -euo pipefail
cd "$(dirname "$0")/.."
KAYNAK=../web
rm -rf www && mkdir -p www
for f in index.html uygulama.js mikrofon.js stil.css projeler.json simge.svg simge-192.png simge-512.png simge-180.png manifest.webmanifest; do
  cp "$KAYNAK/$f" www/
done
# Uygulamada servis çalışanı yok; yasal sayfalar tarayıcıda açılır (https://atolyem.vardan.systems/gizlilik).
echo "www hazır: $(du -sh www | cut -f1)"
