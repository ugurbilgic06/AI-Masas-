#!/bin/bash
# Atölyem'in kendisini iPhone benzeticisinde kurar ve satın almayı sahte mağazayla (Xcode StoreKit testi) dener.
# Uygulamanın arayüz paketi, köprüsü ve RevenueCat eklentisi mağazaya gidenle aynıdır; yalnız index.html'e deneme.js
# eklenir. Kullanım (macOS): calistir.sh <depo kopyası> <çıktı klasörü> "<iOS sürümleri>"   ör. "18.6 26.1"
# iOS 26.3-26.5 benzeticisinde komut satırından başlatılan test sahte mağazaya bağlanmıyor (Apple FB22237318): alım
# gerçek App Store'a gider ve "Sign in to Apple Account" penceresi açılır. O sürümlerde yalnız bu pencereye bakılır.
# GitHub'ın Xcode 27.2 makinesinde de öyle: ölçüt çağrının iki kez ulaşması, ekran görüntüsünde ödeme penceresinin doğru ürün
# ve fiyatla görünmesidir (22 Ara 2026). iOS 27'de tam alım Mac'te, Xcode 27.3 ile denenir.
# iOS 18.6 benzeticisinin sahte mağazası çok yavaş: uygulamanın kodu olmadan yapılan alım bile (Dogrudan) 42 sn sürdü,
# uygulamadaki 12-200 sn (22 Ara 2026). Orada ölçüt, çağrının iPhone tarafına ulaşması ve en az bir alımın düşmesidir.
# DİKKAT: verilen depo kopyasının Xcode projesi değişir; geçici bir kopya ver.
set -euo pipefail
BURASI=$(cd "$(dirname "$0")" && pwd)
SK="$(cd "$1" && pwd)/atolyem/store-kit"
mkdir -p "$2"; CIKTI=$(cd "$2" && pwd)
D=$(mktemp -d)
sureli() { local sn=$1; shift; perl -e 'alarm shift; exec @ARGV' "$sn" "$@"; }

cd "$SK"
npm ci --no-audit --no-fund --loglevel=error
bash scripts/web-kopyala.sh
# Abonelik durumu canlı sunucudan bir kez okunur (uygulama kökeni gönderilmez: sayaçlara girmez, kayıt açmaz).
curl -sf "https://atolyem.vardan.systems/api/durum?cihaz=ci-satinalma-denemesi-01&surum=2.0.1&ilk=0" > "$D/durum.json"
[ -z "${GITHUB_ACTIONS:-}" ] || echo "::add-mask::$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).rc?.ios || "yok"' "$D/durum.json")"
node -e '
  const fs = require("fs"), d = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
  if (!d.ok || !d.satis || !d.rc?.ios) { console.error("sunucuda satış açık değil"); process.exit(1); }
  fs.writeFileSync("www/deneme-durum.js", "window.__DURUM = " + JSON.stringify(d) + ";\n");
  const h = fs.readFileSync("www/index.html", "utf8");
  fs.writeFileSync("www/index.html", h.replace("<script", "<script src=\"deneme-durum.js\"></script>\n<script src=\"deneme.js\"></script>\n<script"));
' "$D/durum.json"
cp "$BURASI/deneme.js" www/
npx cap sync ios > "$D/sync.log" 2>&1 || { tail -20 "$D/sync.log"; exit 1; }
grep -c "deneme.js" ios/App/App/public/index.html

ruby -e 'require "xcodeproj"' 2>/dev/null || sudo gem install xcodeproj -N
ruby "$BURASI/hazirla.rb" "$SK/ios/App/App.xcodeproj" "$BURASI"
xcodebuild -version
cd "$SK/ios/App"
xcodebuild build-for-testing -project App.xcodeproj -scheme SatinAlmaDenemesi -configuration Debug \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath "$D/dd" ARCHS=arm64 CODE_SIGN_IDENTITY=- DEVELOPMENT_TEAM= \
  > "$D/derleme.log" 2>&1 || { grep -E "error:|warning: .*StoreKit" "$D/derleme.log" | head -30; tail -30 "$D/derleme.log"; exit 1; }
TEST=$(find "$D/dd/Build/Products" -name "*.xctestrun" | head -1)
echo "derlendi: $(basename "$TEST")"

dene() { # benzetici, test sınıfı, xcodebuild kaydı
  sureli 500 xcodebuild test-without-building -xctestrun "$TEST" -destination "platform=iOS Simulator,id=$1" \
    -only-testing:"SatinAlmaDenemesi/$2" > "$3" 2>&1 || true
}
: > "$CIKTI/sonuc.txt"
for S in $3; do
  read -r R T < <(xcrun simctl list runtimes -j | python3 -c '
import json, sys
for r in json.load(sys.stdin)["runtimes"]:
    if r.get("isAvailable") and r["version"] == sys.argv[1] and ".iOS-" in r["identifier"]:
        t = [d for d in r["supportedDeviceTypes"] if d["name"] in ("iPhone 17", "iPhone 16")]
        print(r["identifier"], t[-1]["identifier"]); break
' "$S") || { echo "[$S] bu iOS bu makinede yok" | tee -a "$CIKTI/sonuc.txt"; continue; }
  U=$(xcrun simctl create "atolyem-$S" "$T" "$R")
  xcrun simctl boot "$U"; sureli 240 xcrun simctl bootstatus "$U" > /dev/null 2>&1 || true
  SATIRLAR="/tmp/satinalma-$U.txt" # test buraya yazar (SatinAlma.swift, yaz)
  # iOS 27'nin yeni açılmış benzeticisinde ilk koşan deneme sahte mağazaya bağlanmıyor: hangi deneme olursa olsun, uygulamanın
  # kodu olmayan Dogrudan'da bile "Sign in to Apple Account" çıkıyor ve alım düşmüyor; ikinci koşu bağlanıyor (Mac 2, iOS 27.2,
  # 22 Ara 2026). İlk koşu ısınmadır, sonucu yazılmaz.
  if [ "${S%%.*}" -ge 27 ]; then dene "$U" Dogrudan "$D/$S-isinma.log"; fi
  for SINIF in Alim Dogrudan Pencere; do
    KAYIT="$D/$S-$SINIF.log"
    rm -f "$SATIRLAR"
    dene "$U" "$SINIF" "$KAYIT" &
    P=$!
    while kill -0 "$P" 2>/dev/null; do
      if [ "$SINIF" = Pencere ] && grep -qs "pencere: Hoca düğmesi" "$SATIRLAR"; then
        for SN in 9 33; do # düğmeden 9 ve 33 sn sonra (iOS 18'de ilk alım yavaş açılıyor)
          sleep $((SN == 9 ? 9 : 24))
          xcrun simctl io "$U" screenshot "$D/$S.png" > /dev/null 2>&1 &&
            sips -Z 1100 -s format jpeg -s formatOptions 60 "$D/$S.png" --out "$CIKTI/ios-$S-${SN}sn.jpg" > /dev/null || true
        done
        break
      fi
      sleep 1
    done
    wait "$P" || true
    if [ -s "$SATIRLAR" ]; then sed "s/^SATINALMA/[$S]/" "$SATIRLAR"; else echo "[$S] $SINIF: test satır yazmadı"; tail -25 "$KAYIT"; fi | tee -a "$CIKTI/sonuc.txt"
    CAGRI=$(grep -ac "To Native ->  Purchases purchasePackage" "$KAYIT" || true)
    [ "$SINIF" = Alim ] && echo "[$S] iPhone tarafına ulaşan satın alma çağrısı: $CAGRI" | tee -a "$CIKTI/sonuc.txt"
    { grep -hE "Test Case .*(passed|failed)|error: -\[|Testing failed|crashed" "$KAYIT" || true; } | head -8 | sed "s/^/[$S] /" | tee -a "$CIKTI/sonuc.txt"
  done
  xcrun simctl shutdown "$U"; xcrun simctl delete "$U"; rm -f "$SATIRLAR"
done
# Ekranlar kayda base64 yazılır (çıktı arşivi her yerden indirilemiyor).
for f in "$CIKTI"/ios-*.jpg; do
  [ -f "$f" ] || continue
  echo "RESIM $(basename "$f")"; base64 -b 4000 -i "$f"; echo "RESIMSON"
done
