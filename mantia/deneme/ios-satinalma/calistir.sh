#!/bin/bash
# Mantia'nın kendisini iPhone benzeticisinde kurar ve satın almayı Xcode'un sahte mağazasıyla baştan sona dener: Plus
# aboneliği ve 15 dakikalık paket alınır, ikisinin de uygulamada açıldığına bakılır; para geçmez. Arayüz paketi, kabuk,
# köprü ve RevenueCat eklentisi mağazaya gidenle aynıdır. RevenueCat'in sunucusu yerine sahte-rc.mjs, Mantia'nın sunucusu
# yerine deneme.js yanıt verir: anahtar gerekmez, gerçek projeye kayıt düşmez. Ürünler magaza/liste.en.json'dan gelir.
# Kullanım (macOS): calistir.sh <çıktı klasörü> "<iOS sürümleri>"   ör. "26.1"
# SINIFLAR="Pencere" yalnız satın alma penceresini açar. iOS 26.3-26.5 benzeticisi komut satırından başlayan testte sahte
# mağazaya bağlanmıyor (Apple FB22237318), pencere açılıyor ama Apple hesabı istiyor; GitHub makinesindeki 27.2 (Xcode 27.2)
# de öyle. 18.6'nınki çok yavaş. Tam alım 26.1'de, iOS 27'de ise Xcode 27.3'lü bir Mac'te denenir.
# DİKKAT: bu depo kopyasının Xcode projesi değişir; işi bitince atılacak bir kopyada çalıştır.
set -euo pipefail
BURASI=$(cd "$(dirname "$0")" && pwd)
SK=$(cd "$BURASI/../../store-kit" && pwd)
mkdir -p "$1"; CIKTI=$(cd "$1" && pwd)
D=$(mktemp -d)
SINIFLAR=${SINIFLAR:-Alim Pencere}
sureli() { local sn=$1; shift; perl -e 'alarm shift; exec @ARGV' "$sn" "$@"; }

node "$BURASI/urunler.mjs" "$BURASI/Urunler.storekit"
cd "$SK"
npm ci --no-audit --no-fund --loglevel=error
npm run web | tail -1
cp "$BURASI/deneme.js" www/
node -e '
  const fs = require("fs"), y = "www/index.html", h = fs.readFileSync(y, "utf8"), i = h.search(/<script[^>]*type="module"/);
  if (i < 0) throw new Error("uygulamanın betiği bulunamadı");
  fs.writeFileSync(y, h.slice(0, i) + "<script src=\"deneme.js\"></script>\n" + h.slice(i));'
npx cap sync ios > "$D/sync.log" 2>&1 || { tail -20 "$D/sync.log"; exit 1; }
grep -c 'src="deneme.js"' ios/App/App/public/index.html
# Yalnız bu kopyada: bilgisayardaki taklit sunucuya http ile gidilebilsin.
/usr/libexec/PlistBuddy -c 'Add :NSAppTransportSecurity dict' -c 'Add :NSAppTransportSecurity:NSAllowsArbitraryLoads bool true' ios/App/App/Info.plist

ruby -e 'require "xcodeproj"' 2> /dev/null || sudo gem install xcodeproj -N
ruby "$BURASI/hazirla.rb" "$SK/ios/App/App.xcodeproj" "$BURASI"
xcodebuild -version
cd "$SK/ios/App"
xcodebuild build-for-testing -project App.xcodeproj -scheme SatinAlmaDenemesi -configuration Debug \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath "$D/dd" ARCHS=arm64 CODE_SIGN_IDENTITY=- DEVELOPMENT_TEAM= \
  > "$D/derleme.log" 2>&1 || { grep -E "error:" "$D/derleme.log" | head -30; tail -30 "$D/derleme.log"; exit 1; }
TEST=$(find "$D/dd/Build/Products" -name "*.xctestrun" | head -1)
echo "derlendi: $(basename "$TEST")"

: > "$CIKTI/sonuc.txt"
GECTI=1
for S in $2; do
  read -r R T < <(xcrun simctl list runtimes -j | python3 -c '
import json, re, sys
for r in json.load(sys.stdin)["runtimes"]:
    # Bir sürümün iki kaydı olabiliyor (biri yalnız katlanan iPhone için): numaralı iPhone bulunan alınır.
    t = [d for d in r.get("supportedDeviceTypes", []) if re.fullmatch(r"iPhone \d+( Pro)?", d["name"])]
    if t and r.get("isAvailable") and r["version"] == sys.argv[1] and ".iOS-" in r["identifier"]:
        print(r["identifier"], max(t, key=lambda d: int(d["name"].split()[1]))["identifier"]); break
' "$S") || { echo "[$S] bu iOS bu makinede yok" | tee -a "$CIKTI/sonuc.txt"; GECTI=0; continue; }
  U=$(xcrun simctl create "satinalma-$S" "$T" "$R")
  xcrun simctl boot "$U"; sureli 600 xcrun simctl bootstatus "$U" > /dev/null 2>&1 || true
  SATIRLAR="/tmp/satinalma-$U.txt" # test buraya yazar (SatinAlma.swift, yaz)
  for SINIF in $SINIFLAR; do
    KAYIT="$D/$S-$SINIF.log"
    rm -f "$SATIRLAR"
    node "$BURASI/sahte-rc.mjs" "$CIKTI/rc-$S-$SINIF.txt" & RC=$!
    sureli 560 xcodebuild test-without-building -xctestrun "$TEST" -destination "platform=iOS Simulator,id=$U" \
      -only-testing:"SatinAlmaDenemesi/$SINIF" > "$KAYIT" 2>&1 & P=$!
    while kill -0 "$P" 2> /dev/null; do
      if [ "$SINIF" = Pencere ] && grep -qs "pencere: düğme" "$SATIRLAR"; then
        sleep 14
        xcrun simctl io "$U" screenshot "$D/$S.png" > /dev/null 2>&1 && sips -Z 1100 -s format jpeg -s formatOptions 70 "$D/$S.png" --out "$CIKTI/pencere-$S.jpg" > /dev/null || true
        break
      fi
      sleep 1
    done
    wait "$P" || true
    kill "$RC" 2> /dev/null || true
    if [ -s "$SATIRLAR" ]; then sed "s/^SATINALMA/[$S]/" "$SATIRLAR"; else echo "[$S] $SINIF: test satır yazmadı"; tail -25 "$KAYIT"; fi | tee -a "$CIKTI/sonuc.txt"
    { grep -hE "Test Case .*(passed|failed)|error: -\[|Testing failed|crashed" "$KAYIT" || true; } | head -6 | sed "s/^/[$S] /" | tee -a "$CIKTI/sonuc.txt"
    { grep '/v1/receipts' "$CIKTI/rc-$S-$SINIF.txt" || true; } | sed "s/^/[$S] makbuz: /" | tee -a "$CIKTI/sonuc.txt"
  done
  if [[ " $SINIFLAR " == *" Alim "* ]]; then
    for k in "abonelik: ALINDI" "abonelik: uygulamada AÇILDI" "dakika paketi: ALINDI" "dakika paketi: uygulamada AÇILDI" "SONUÇ 2 işlem"; do
      grep -qF "[$S] $k" "$CIKTI/sonuc.txt" || { echo "[$S] KALDI: $k" | tee -a "$CIKTI/sonuc.txt"; GECTI=0; }
    done
  fi
  # Pencere açıkken düğme kilitli bekler ve hata yazmaz; pencerenin kendisine pencere-<sürüm>.jpg'de gözle bakılır.
  if [[ " $SINIFLAR " == *" Pencere "* ]]; then
    grep -F "[$S] pencere: 30 sn sonra" "$CIKTI/sonuc.txt" | grep -F "(kilitli)" | grep -qF '"hatalar":[]' \
      || { echo "[$S] KALDI: satın alma penceresi" | tee -a "$CIKTI/sonuc.txt"; GECTI=0; }
  fi
  xcrun simctl shutdown "$U"; xcrun simctl delete "$U"; rm -f "$SATIRLAR"
done
[ "$GECTI" = 1 ] && echo "satın alma denemesi geçti" | tee -a "$CIKTI/sonuc.txt"
[ "$GECTI" = 1 ]
