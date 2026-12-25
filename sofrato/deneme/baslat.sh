#!/usr/bin/env bash
# Sofrato yerel deneme düzenini başlatır: sunucu (wrangler dev), site dosyaları, sahte model,
# sahte RevenueCat ve uygulama (vite). İnternet, OpenRouter ya da mağaza gerekmez. Ayrıntı: OKU.md
set -euo pipefail
BURASI="$(cd "$(dirname "$0")" && pwd)"
SOFRATO="$(dirname "$BURASI")"
D="${SOFRATO_DENEME:-/tmp/sofrato-deneme}"
mkdir -p "$D/sunucu" "$D/kayit"

# Sunucu: depodaki worker.js, dış adresleri yerel taklitlere çevrilmiş.
sed -e 's#^const KAYNAK = .*#const KAYNAK = "http://127.0.0.1:8788";#' \
    -e 's#^const OR = .*#const OR = "http://127.0.0.1:8790/api";#' \
    -e 's#^const RC_API = .*#const RC_API = "http://127.0.0.1:8791/v1/subscribers/";#' \
    -e 's#^const PLAY = .*#const PLAY = "http://127.0.0.1:8791/play?id=";#' \
    -e 's#^const INSTACART_HOST = .*#const INSTACART_HOST = { uretim: "http://127.0.0.1:8790", gelistirme: "http://127.0.0.1:8790" };#' \
    "$SOFRATO/sunucu/worker.js" > "$D/sunucu/worker.js"
[ "$(grep -c '^const \(KAYNAK\|OR\|RC_API\|PLAY\) = "http://127.0.0.1' "$D/sunucu/worker.js")" = 4 ] || { echo "worker.js'de adres satırları bulunamadı" >&2; exit 1; }
grep -q '^const INSTACART_HOST = { uretim: "http://127.0.0.1' "$D/sunucu/worker.js" || { echo "worker.js'de Instacart adresi bulunamadı" >&2; exit 1; }
cp "$BURASI/wrangler.jsonc" "$D/sunucu/"
cp "$BURASI/package.json" "$BURASI/sahte-model.mjs" "$BURASI/sahte-rc.mjs" "$D/"
[ -f "$D/kayit/rc-durum.json" ] || echo '{}' > "$D/kayit/rc-durum.json"
[ -d "$D/node_modules/wrangler" ] || (cd "$D" && npm install --no-audit --no-fund --loglevel=error)
[ -d "$SOFRATO/uygulama/node_modules" ] || (cd "$SOFRATO/uygulama" && npm ci --no-audit --no-fund --loglevel=error)

# Yerel veritabanı şeması (sema.sql tekrar çalıştırılabilir: CREATE ... IF NOT EXISTS).
(cd "$D/sunucu" && npx wrangler d1 execute sofrato-db --local --file "$SOFRATO/sunucu/sema.sql" > "$D/kayit/sema.log" 2>&1) \
  || { echo "sema.sql uygulanamadı, kayıt: $D/kayit/sema.log" >&2; exit 1; }
# Bütün denemeler aynı ağdan gelir: ağın günlük ücretsiz süresi dolmuşsa ("Bu ağdan bugünkü ücretsiz süre doldu") sıfırlanır.
(cd "$D/sunucu" && npx wrangler d1 execute sofrato-db --local --command "DELETE FROM ip_gun" >> "$D/kayit/sema.log" 2>&1) || true

# Sahte kamera (Playwright) ve "son kare" görseli.
if [ ! -f "$D/kamera.y4m" ]; then
  ffmpeg -loglevel error -y -loop 1 -i "$SOFRATO/tasarim/gorsel/mutfak-menemen.jpg" -frames:v 5 -r 5 -vf "scale=720:960,format=yuv420p" "$D/kamera.y4m"
  ffmpeg -loglevel error -y -i "$SOFRATO/tasarim/gorsel/mutfak-menemen.jpg" -vf "scale=720:960" -q:v 4 "$D/kendi-is.jpg"
fi

acik() { curl -s --noproxy '*' -o /dev/null --max-time 2 "http://127.0.0.1:$1/" ; }
baslat() { # ad port komut...
  local ad=$1 port=$2; shift 2
  if acik "$port"; then echo "$ad zaten açık ($port)"; return; fi
  setsid nohup "$@" > "$D/kayit/$ad.log" 2>&1 < /dev/null &
}
(cd "$D/sunucu" && baslat sunucu 8787 npx wrangler dev --port 8787 --local --test-scheduled)
(cd "$D/kayit" && baslat model 8790 node "$D/sahte-model.mjs")
(cd "$D/kayit" && baslat rc 8791 node "$D/sahte-rc.mjs")
baslat statik 8788 python3 -m http.server 8788 --bind 127.0.0.1 --directory "$SOFRATO"
(cd "$SOFRATO/uygulama" && baslat vite 5173 npx vite --host 127.0.0.1 --port 5173)

for i in $(seq 1 90); do
  hepsi=1
  for p in 8787 8788 8790 8791 5173; do acik "$p" || hepsi=0; done
  [ $hepsi = 1 ] && break
  sleep 1
done
for p in 8787 8788 8790 8791 5173; do acik "$p" && echo "açık: $p" || echo "KAPALI: $p (kayıt: $D/kayit/)"; done
curl -s --noproxy '*' http://127.0.0.1:8787/api/saglik; echo
echo "Uygulama: http://127.0.0.1:5173/  Yönetim: http://127.0.0.1:8787/yonetim?kod=yerel-test-kodu-1234"
