#!/bin/bash
# Atölyem'in kendi iOS kabuğunda canlı ders denemesi (macOS, benzetici): ders.js, uygulamanın sayfasına eklenir.
# Kullanım: kabuk.sh <çıktı klasörü> "<iOS sürümleri>"   ör. "18.6 26.1" ya da "27" (o ana sürümün en yenisi)
# Sürümün yanına aygıt yazılabilir: "27:ipad" (mağaza incelemesi iPhone uygulamasını iPad'de açabilir; pencere düğmeleri
# sayfanın üstüne çizilir, resme gözle bakılmalı), "27:duo" (katlanan iPhone, kapalı hâliyle: iOS 27.1 SDK'sıyla derlenen
# uygulama kamera şeridinin altına da çizilir), "27:se" (küçük ekran).
# Yalnız derlemek: kabuk.sh <çıktı klasörü> derle → App.tar.gz. HAZIR=<App.tar.gz>: derlenmiş uygulama denenir (mağaza
# paketi Xcode 27 ile derlenir, eski iOS'ta da o SDK'yla derlenen uygulamaya bakılmalı).
# KAT: yavaş makinede süre katsayısı. Gerçek sunucuyla sürüm başına yaklaşık 2 dakikalık ders açılır (10 sent kadar).
# KISA=1: yalnız ilk açılış (onaydan hazırlığa), Keşfet, hesap ve klavye; ders açılmaz.
set -u
BURASI=$(cd "$(dirname "$0")" && pwd)
KOK=$(cd "$BURASI/../../.." && pwd)
mkdir -p "$1"; CIKTI=$(cd "$1" && pwd)
KAT=${KAT:-1}
PAKET=com.vardan.atolyem
T=$(mktemp -d)

if [ -n "${HAZIR:-}" ]; then
  tar -xzf "$HAZIR" -C "$T" || exit 1
  UYG="$T/App.app"
else
  cd "$KOK/atolyem/store-kit" || exit 1
  npm ci --no-audit --no-fund --loglevel=error && npm run web | tail -1 && npx cap sync ios | tail -2 || exit 1
  xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator \
    -destination 'generic/platform=iOS Simulator' -derivedDataPath "$T/dd" ARCHS=arm64 ONLY_ACTIVE_ARCH=NO CODE_SIGNING_ALLOWED=NO build > "$T/derleme.txt" 2>&1 || { tail -40 "$T/derleme.txt"; exit 1; }
  UYG="$T/dd/Build/Products/Debug-iphonesimulator/App.app"
fi
echo "uygulama $(plutil -extract CFBundleShortVersionString raw "$UYG/Info.plist"), derleme $(plutil -extract DTSDKName raw "$UYG/Info.plist")"
[ "$2" = derle ] && { tar -czf "$CIKTI/App.tar.gz" -C "${UYG%/*}" App.app; exit; }
# Sayfa betiği uygulamanın kendi betiğinden önce çalışır (modül betikleri sayfa çözülünce başlar).
python3 - "$UYG/public/index.html" "$BURASI/ders.js" "$KAT" "${KISA:-0}" <<'P'
import sys
yol, betik, kat, kisa = sys.argv[1:]
s = open(yol, encoding="utf8").read()
assert "</body>" in s
open(yol, "w", encoding="utf8").write(s.replace("</body>", f"<script>window.__kat = {kat}; window.__kisa = {kisa};</script><script>" + open(betik, encoding="utf8").read() + "</script></body>"))
P

: > "$CIKTI/sonuc.txt"
for IS in $2; do
  S=${IS/:/-}; AYGIT='^iPhone [0-9]+$'; EKRAN=()
  case $IS in *:ipad) AYGIT='^iPad Air 11';; *:duo) AYGIT='^iPhone Duo'; EKRAN=(--display=primary);; *:se) AYGIT='^iPhone SE';; esac
  read -r R CIHAZ <<< "$(xcrun simctl list runtimes -j | python3 -c '
import json, re, sys
r = [x for x in json.load(sys.stdin)["runtimes"] if x.get("isAvailable") and ".iOS-" in x["identifier"] and (x["version"] + ".").startswith(sys.argv[1] + ".")]
r.sort(key=lambda x: [int(p) for p in x["version"].split(".")])
sayi = lambda d: [int(p) for p in re.findall(r"\d+", d["name"])]
for x in reversed(r):
    t = [d for d in x["supportedDeviceTypes"] if re.search(sys.argv[2], d["name"])]
    if t:
        print(x["identifier"], max(t, key=sayi)["identifier"])
        break' "${IS%%:*}" "$AYGIT")"
  [ -n "$R" ] || { echo "KALDI  iOS $S bu makinede yok" | tee -a "$CIKTI/sonuc.txt"; continue; }
  U=$(xcrun simctl create "atolyem-ders-$S" "$CIHAZ" "$R") && xcrun simctl boot "$U" && xcrun simctl bootstatus "$U" > /dev/null
  echo "== iOS $S ${R##*.} ${CIHAZ##*.}" | tee -a "$CIKTI/sonuc.txt"
  K="$CIKTI/$S-konsol.txt"
  xcrun simctl install "$U" "$UYG"
  xcrun simctl privacy "$U" grant microphone $PAKET
  xcrun simctl io "$U" screenshot ${EKRAN[@]+"${EKRAN[@]}"} "$T/ilk.png" > /dev/null 2>&1 # ilk çekim yavaş makinede bir dakikayı bulur
  xcrun simctl launch --console-pty "$U" $PAKET > "$K" 2>&1 &
  SUREC=$!; SON=$((SECONDS + 500 * KAT)); ALINAN=0; GITTI=; UZUN=
  # Betik "KOPRU kare <ad>" yazınca ekran çekilir; "KOPRU arka plan" yazınca 8, "KOPRU uzun çıkış" yazınca 58 saniyeliğine
  # Ayarlar açılır.
  while [ $SECONDS -lt $SON ]; do
    ISTENEN=$(grep -ac 'KOPRU kare ' "$K")
    if [ "$ISTENEN" -gt "$ALINAN" ]; then
      ALINAN=$((ALINAN + 1))
      xcrun simctl io "$U" screenshot ${EKRAN[@]+"${EKRAN[@]}"} "$CIKTI/$S-$(grep -ao 'KOPRU kare [a-z0-9-]*' "$K" | sed -n "${ALINAN}p" | cut -d' ' -f3).png" > /dev/null 2>&1
      continue
    fi
    if [ -z "$GITTI" ] && grep -aq 'KOPRU arka plan' "$K"; then
      GITTI=1
      xcrun simctl launch "$U" com.apple.Preferences > /dev/null; sleep 8
      xcrun simctl launch "$U" $PAKET > /dev/null
      continue
    fi
    if [ -z "$UZUN" ] && grep -aq 'KOPRU uzun çıkış' "$K"; then
      UZUN=1
      xcrun simctl launch "$U" com.apple.Preferences > /dev/null; sleep 58
      xcrun simctl launch "$U" $PAKET > /dev/null
      continue
    fi
    grep -aq 'KOPRU bitti' "$K" && break
    sleep 0.5
  done
  kill "$SUREC" 2>/dev/null
  { grep -a 'KOPRU' "$K" | grep -av 'KOPRU kare' | tr -d '\r' | sed 's/.*KOPRU //'; grep -aq 'KOPRU bitti' "$K" || { echo "KALDI  deneme bitmedi"; tail -15 "$K" | cut -c1-300; }; } | tee -a "$CIKTI/sonuc.txt"
  xcrun simctl shutdown "$U"; xcrun simctl delete "$U"
done
# Ekranlar kayda base64 yazılır (çıktı arşivi her yerden indirilemiyor).
for f in "$CIKTI"/*.png; do
  [ -f "$f" ] || continue
  J="${f%.png}.jpg"; sips -Z 900 -s format jpeg -s formatOptions 60 "$f" --out "$J" > /dev/null && rm "$f"
  echo "RESIM $(basename "$J")"; base64 -b 4000 -i "$J"; echo "RESIMSON"
done
! grep -q '^KALDI' "$CIKTI/sonuc.txt"
