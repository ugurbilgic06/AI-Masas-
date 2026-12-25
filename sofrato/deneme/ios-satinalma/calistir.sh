#!/bin/bash
# Sofrato'nun kendisini iPhone benzeticisinde kurar ve satın almayı sahte mağazayla (Xcode StoreKit testi) uçtan uca dener:
# ek dakika, abonelik, abonenin ek dakikası ve geri yükleme; hepsinin uygulamada açıldığına bakılır, para geçmez. Arayüz
# paketi, kabuk, köprü ve RevenueCat eklentisi mağazaya gidenle, sunucu da canlıdakiyle aynı koddur (worker.js, wrangler).
# Yalnız RevenueCat'in sunucusu taklittir (sahte-rc.mjs): anahtar gerekmez, gerçek projeye ve canlı sunucuya kayıt düşmez.
# Kullanım (macOS): calistir.sh <çıktı klasörü> "<iOS sürümleri>"   ör. "26.1"
# iOS 26.3-26.5 benzeticisi komut satırından başlatılan testte sahte mağazaya bağlanmıyor (Apple FB22237318), iOS 18.6
# benzeticisinin sahte mağazası çok yavaş (Atölyem denemesinin bulgusu): 26.1 ve 27.2 kullanılır.
# DİKKAT: bu depo kopyasının Xcode projesi değişir; işi bitince atılacak bir kopyada çalıştır.
set -euo pipefail
BURASI=$(cd "$(dirname "$0")" && pwd)
SOFRATO=$(cd "$BURASI/../.." && pwd)
SK="$SOFRATO/store-kit"
mkdir -p "$1"; CIKTI=$(cd "$1" && pwd)
D=$(mktemp -d)
SUNUCU=http://127.0.0.1:8787
sureli() { local sn=$1; shift; perl -e 'alarm shift; exec @ARGV' "$sn" "$@"; }
ACILAN=()
kapat() { for p in "${ACILAN[@]:-}"; do [ -z "$p" ] || { pkill -P "$p" || true; kill "$p" 2>/dev/null || true; }; done; }
trap kapat EXIT

# Sunucu (baslat.sh'teki gibi): depodaki worker.js, dış adresleri bu bilgisayardaki taklitlere çevrilmiş. Şefin modeli gerekmez.
sunucuKur() {
  mkdir -p "$D/sunucu"
  sed -e 's#^const KAYNAK = .*#const KAYNAK = "http://127.0.0.1:8788";#' \
      -e 's#^const OR = .*#const OR = "http://127.0.0.1:8790/api";#' \
      -e 's#^const RC_API = .*#const RC_API = "http://127.0.0.1:8791/v1/subscribers/";#' \
      "$SOFRATO/sunucu/worker.js" > "$D/sunucu/worker.js"
  [ "$(grep -c '^const \(KAYNAK\|OR\|RC_API\) = "http://127.0.0.1' "$D/sunucu/worker.js")" = 3 ] || { echo "worker.js'de adres satırları bulunamadı"; return 1; }
  cp "$BURASI/../wrangler.jsonc" "$D/sunucu/"; cp "$BURASI/../package.json" "$D/"
  (cd "$D" && npm install --no-audit --no-fund --loglevel=error)
  (cd "$D/sunucu" && npx wrangler d1 execute sofrato-db --local --file "$SOFRATO/sunucu/sema.sql" > "$D/sema.log" 2>&1) || { tail -20 "$D/sema.log"; return 1; }
}
sunucuAc() {
  python3 -m http.server 8788 --bind 127.0.0.1 --directory "$SOFRATO" > "$D/statik.log" 2>&1 & ACILAN+=($!)
  (cd "$D/sunucu" && exec npx wrangler dev --port 8787 --local) > "$D/sunucu.log" 2>&1 & ACILAN+=($!)
  for _ in $(seq 1 60); do curl -sf -o /dev/null --max-time 2 "$SUNUCU/api/saglik" && break; sleep 1; done
  curl -sf -o /dev/null --data 'satis_acik=1&rc_ios=appl_DenemeAnahtari' "$SUNUCU/yonetim/ayar?kod=yerel-test-kodu-1234" || { tail -20 "$D/sunucu.log"; return 1; }
  curl -s "$SUNUCU/api/durum?cihaz=ci-satinalma-yoklama" | python3 -c 'import json, sys; d = json.load(sys.stdin); assert d["satis"] and d["rc"]["ios"] and len(d["paketler"]) == 2, d; print("sunucu hazır:", d["surum"], "satış açık")'
}

uygulamaKur() {
  cd "$SK"
  npm ci --no-audit --no-fund --loglevel=error
  npm run web | tail -1
  cp "$BURASI/deneme.js" www/
  node -e '
    const fs = require("fs"), y = "www/index.html", h = fs.readFileSync(y, "utf8"), i = h.search(/<script[^>]*type="module"/);
    if (i < 0) throw new Error("uygulamanın betiği bulunamadı");
    fs.writeFileSync(y, h.slice(0, i) + "<script src=\"deneme.js\"></script>\n" + h.slice(i));'
  npx cap sync ios > "$D/sync.log" 2>&1 || { tail -20 "$D/sync.log"; return 1; }
  grep -c 'src="deneme.js"' ios/App/App/public/index.html
  # Yalnız bu kopyada: bilgisayardaki sunucuya http ile gidilebilsin.
  /usr/libexec/PlistBuddy -c 'Add :NSAppTransportSecurity dict' -c 'Add :NSAppTransportSecurity:NSAllowsArbitraryLoads bool true' ios/App/App/Info.plist
  ruby -e 'require "xcodeproj"' 2>/dev/null || sudo gem install xcodeproj -N
  ruby "$BURASI/hazirla.rb" "$SK/ios/App/App.xcodeproj" "$BURASI"
  xcodebuild -version
  cd "$SK/ios/App"
  xcodebuild build-for-testing -project App.xcodeproj -scheme SatinAlmaDenemesi -configuration Debug \
    -destination 'generic/platform=iOS Simulator' -derivedDataPath "$D/dd" ARCHS=arm64 CODE_SIGN_IDENTITY=- DEVELOPMENT_TEAM= \
    > "$D/derleme.log" 2>&1 || { grep -E "error:" "$D/derleme.log" | head -30; tail -30 "$D/derleme.log"; return 1; }
}

sunucuKur > "$D/sunucu-kur.log" 2>&1 & SK_IS=$!
uygulamaKur
wait "$SK_IS" || { cat "$D/sunucu-kur.log"; exit 1; }
sunucuAc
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
  for SINIF in Isinma Alim GeriYukle Pencere; do
    KAYIT="$D/$S-$SINIF.log"
    rm -f "$SATIRLAR"; touch "$SATIRLAR"
    node "$BURASI/sahte-rc.mjs" "$CIKTI/rc-$S-$SINIF.txt" & RC=$!
    sureli 560 xcodebuild test-without-building -xctestrun "$TEST" -destination "platform=iOS Simulator,id=$U" \
      -only-testing:"SatinAlmaDenemesi/$SINIF" > "$KAYIT" 2>&1 & P=$!
    cekilen=0
    while kill -0 "$P" 2>/dev/null; do
      AD=$(sed -n 's/^SATINALMA CEK //p' "$SATIRLAR" | sed -n "$((cekilen + 1))p")
      if [ -n "$AD" ]; then
        cekilen=$((cekilen + 1))
        xcrun simctl io "$U" screenshot "$D/$AD.png" > /dev/null 2>&1 && sips -Z 1100 -s format jpeg -s formatOptions 70 "$D/$AD.png" --out "$CIKTI/$AD-$S.jpg" > /dev/null || true
      fi
      sleep 1
    done
    wait "$P" || true
    kill "$RC" 2>/dev/null || true
    if [ -s "$SATIRLAR" ]; then sed -e '/^SATINALMA CEK /d' -e "s/^SATINALMA/[$S]/" "$SATIRLAR"; else echo "[$S] $SINIF: test satır yazmadı"; tail -25 "$KAYIT"; fi | tee -a "$CIKTI/sonuc.txt"
    { grep -hE "Test Case .*(passed|failed)|error: -\[|Testing failed|crashed" "$KAYIT" || true; } | head -6 | sed "s/^/[$S] /" | tee -a "$CIKTI/sonuc.txt"
    { grep '/v1/receipts' "$CIKTI/rc-$S-$SINIF.txt" || true; } | sed "s/^/[$S] makbuz: /" | tee -a "$CIKTI/sonuc.txt"
  done
  for k in "ek dakika: ALINDI" "ek dakika: uygulamada AÇILDI" "abonelik: ALINDI" "abonelik: uygulamada AÇILDI" "abonenin ek dakikası: ALINDI" \
    "abonenin ek dakikası: uygulamada AÇILDI" "SONUÇ 3 işlem" "geri yükleme: uygulamada AÇILDI" "alım yokken geri yükleme: uygulama SÖYLEDİ"; do
    if grep -qF "[$S] $k" "$CIKTI/sonuc.txt"; then DURUM=GEÇTİ; else DURUM=KALDI; GECTI=0; fi
    echo "[$S] $DURUM: $k" | tee -a "$CIKTI/sonuc.txt"
  done
  xcrun simctl shutdown "$U"; xcrun simctl delete "$U"; rm -f "$SATIRLAR"
done
grep -E "^(✘|\[wrangler:err|Error)" "$D/sunucu.log" | head -5 || true
[ "$GECTI" = 1 ] && echo "satın alma denemesi geçti" | tee -a "$CIKTI/sonuc.txt"
[ "$GECTI" = 1 ]
