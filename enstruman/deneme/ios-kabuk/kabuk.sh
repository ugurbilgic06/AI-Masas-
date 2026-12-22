#!/bin/bash
# Gerçek iOS kabuğunda deneme (macOS, benzetici). Uygulama bir kez derlenir; aynı kabukta sırayla üç web içeriği açılır:
#   eski  1.0.0 (1) yapısının içeriği: abonelik ekranında "Abone ol" (satin-alma.js)
#   yeni  bu daldaki içerik, aynı deneme
#   ders  bu daldaki içerik: akort aleti, örnek çalma, dinleme, gerçek sunucuyla kısa canlı ders (ders.js)
# Kullanım: kabuk.sh çıktı-klasörü iOS-sürümü (ör. 18.6 ya da 26) [eski commit]
set -u
BURASI=$(cd "$(dirname "$0")" && pwd)
KOK=$(cd "$BURASI/../../.." && pwd)
mkdir -p "$1"
CIKTI=$(cd "$1" && pwd)
SURUM=$2
ESKI=${3:-cadc0a2db55bca5025c0f30c77fc8b75d6ac60ba} # 1.0.0 (1)
PAKET=com.vardan.enstruman
T=$(mktemp -d)

# Kabuk ve yeni web içeriği
cd "$KOK/enstruman/store-kit" || exit 1
npm ci --no-audit --no-fund --loglevel=error && npm run web | tail -1 && npx cap sync ios | tail -2 || exit 1
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath "$T/dd" ARCHS=arm64 ONLY_ACTIVE_ARCH=NO CODE_SIGNING_ALLOWED=NO build > "$T/derleme.txt" 2>&1 || { tail -40 "$T/derleme.txt"; exit 1; }
UYG="$T/dd/Build/Products/Debug-iphonesimulator/App.app"
[ -d "$UYG/public" ] || { echo "web klasörü yok"; ls "$UYG"; exit 1; }

# Eski yayın yapısının web içeriği
cd "$KOK" && git fetch -q --depth=1 origin "$ESKI" && git worktree add -q "$T/eski" "$ESKI" || exit 1
(cd "$T/eski/enstruman/uygulama" && npm ci --no-audit --no-fund --loglevel=error && npx vite build | tail -1) || exit 1

read -r R CIHAZ <<< "$(xcrun simctl list runtimes -j | python3 -c '
import json, sys
r = [x for x in json.load(sys.stdin)["runtimes"] if x.get("isAvailable") and ".iOS-" in x["identifier"] and (x["version"] + ".").startswith(sys.argv[1] + ".")]
x = max(r, key=lambda x: [int(p) for p in x["version"].split(".")])
t = [d for d in x["supportedDeviceTypes"] if "iPhone" in d["name"]]
print(x["identifier"], t[-1]["identifier"])' "$SURUM")"
U=$(xcrun simctl create kabuk "$CIHAZ" "$R") && xcrun simctl boot "$U" && xcrun simctl bootstatus "$U" > /dev/null
echo "== $R ${CIHAZ##*.}" | tee "$CIKTI/sonuc.txt"

ac() { # ad, sayfa betiği, en çok saniye
  cp -R "$UYG" "$T/$1.app"
  if [ "$1" = eski ]; then
    find "$T/$1.app/public" -mindepth 1 -maxdepth 1 ! -name 'cordova*' ! -name plugins -exec rm -rf {} +
    cp -R "$T/eski/enstruman/uygulama/dist/." "$T/$1.app/public/"
  fi
  # Sayfa betiği uygulamanın kendi betiğinden önce çalışır (modül betikleri sayfa çözülünce başlar).
  python3 - "$T/$1.app/public/index.html" "$BURASI/$2" <<'P'
import sys
yol, betik = sys.argv[1:]
s = open(yol, encoding="utf8").read()
assert "</body>" in s
open(yol, "w", encoding="utf8").write(s.replace("</body>", "<script>" + open(betik, encoding="utf8").read() + "</script></body>"))
P
  xcrun simctl install "$U" "$T/$1.app"
  xcrun simctl privacy "$U" grant microphone $PAKET
  xcrun simctl launch --console-pty "$U" $PAKET > "$CIKTI/$1-konsol.txt" 2>&1 &
  local surec=$! son=$((SECONDS + $3)) alinan=0 istenen
  # Betik "KOPRU kare <ad>" yazınca ekran çekilir.
  while [ $SECONDS -lt $son ]; do
    istenen=$(grep -ac 'KOPRU kare ' "$CIKTI/$1-konsol.txt")
    if [ "$istenen" -gt "$alinan" ]; then
      alinan=$((alinan + 1))
      xcrun simctl io "$U" screenshot "$CIKTI/$1-$(grep -ao 'KOPRU kare [a-z0-9-]*' "$CIKTI/$1-konsol.txt" | sed -n "${alinan}p" | cut -d' ' -f3).png" > /dev/null 2>&1
      continue
    fi
    grep -aq 'KOPRU bitti' "$CIKTI/$1-konsol.txt" && break
    sleep 0.5
  done
  xcrun simctl io "$U" screenshot "$CIKTI/$1-son.png" > /dev/null 2>&1
  kill "$surec" 2>/dev/null
  { echo "-- $1"; grep -a 'KOPRU' "$CIKTI/$1-konsol.txt" | grep -av 'KOPRU kare' | tr -d '\r' | sed 's/.*KOPRU //' || true; grep -aq 'KOPRU bitti' "$CIKTI/$1-konsol.txt" || { echo "KALDI  deneme bitmedi"; tail -15 "$CIKTI/$1-konsol.txt"; }; } | tee -a "$CIKTI/sonuc.txt"
  xcrun simctl uninstall "$U" $PAKET
}
ac eski satin-alma.js 100
ac yeni satin-alma.js 100
ac ders ders.js 240
xcrun simctl delete "$U"
cd "$KOK" && git worktree remove --force "$T/eski"
sed -n '/^-- yeni/,$p' "$CIKTI/sonuc.txt" > "$T/yeni.txt"
grep -q 'yanıt geldi' "$T/yeni.txt" && ! grep -q '^KALDI' "$T/yeni.txt"
