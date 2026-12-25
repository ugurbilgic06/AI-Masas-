#!/bin/bash
# Gerçek iOS kabuğunda deneme (macOS, benzetici). Uygulama bir kez derlenir; aynı kabukta sırayla üç web içeriği açılır:
#   eski  1.0.0 (1) yapısının içeriği: abonelik ekranında "Abone ol" (satin-alma.js)
#   yeni  bu daldaki içerik, aynı deneme
#   ders  bu daldaki içerik: akort aleti, örnek çalma, dinleme, gerçek sunucuyla kısa canlı ders (ders.js)
#   klavye  yalnız istenince (BOLUM=klavye): klavye açıkken alttan açılan pencere ve arama kutusu (klavye.js)
# Kullanım: kabuk.sh çıktı-klasörü iOS-sürümü (ör. 18.6 ya da 26) [eski commit]
# Ortam: AYGIT (düzenli ifade; yoksa en yeni iPhone Pro), KAT (yavaş makinede süre katsayısı), BOLUM (açılacak içerikler),
#        HAZIR (önceden derlenmiş App.tar.gz: mağaza paketinin SDK'sıyla derlenen uygulama eski iOS'ta böyle denenir).
# Yalnız derlemek: kabuk.sh çıktı-klasörü derle → çıktı-klasörü/App.tar.gz
set -u
BURASI=$(cd "$(dirname "$0")" && pwd)
KOK=$(cd "$BURASI/../../.." && pwd)
mkdir -p "$1"
CIKTI=$(cd "$1" && pwd)
SURUM=$2
ESKI=${3:-cadc0a2db55bca5025c0f30c77fc8b75d6ac60ba} # 1.0.0 (1)
AYGIT=${AYGIT:-^iPhone [0-9]+ Pro$}
KAT=${KAT:-1}
BOLUM=${BOLUM:-eski yeni ders}
PAKET=com.vardan.enstruman
T=$(mktemp -d)

# Kabuk ve yeni web içeriği
if [ -n "${HAZIR:-}" ]; then
  mkdir "$T/hazir" && tar -xzf "$HAZIR" -C "$T/hazir" || exit 1
  UYG="$T/hazir/App.app"
else
  cd "$KOK/enstruman/store-kit" || exit 1
  npm ci --no-audit --no-fund --loglevel=error && npm run web | tail -1 && npx cap sync ios | tail -2 || exit 1
  xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator \
    -destination 'generic/platform=iOS Simulator' -derivedDataPath "$T/dd" ARCHS=arm64 ONLY_ACTIVE_ARCH=NO CODE_SIGNING_ALLOWED=NO build > "$T/derleme.txt" 2>&1 || { tail -40 "$T/derleme.txt"; exit 1; }
  UYG="$T/dd/Build/Products/Debug-iphonesimulator/App.app"
fi
[ -d "$UYG/public" ] || { echo "web klasörü yok"; ls "$UYG"; exit 1; }
SDK=$(plutil -extract DTSDKName raw "$UYG/Info.plist")
if [ "$SURUM" = derle ]; then
  echo "derlendi: $SDK"; otool -L "$UYG/App" "$UYG"/*.dylib 2>/dev/null | grep -i -E 'DeclaredAge|StoreKit'
  tar -czf "$CIKTI/App.tar.gz" -C "$(dirname "$UYG")" App.app; exit
fi

# Eski yayın yapısının web içeriği
if [[ $BOLUM == *eski* ]]; then
  cd "$KOK" && git fetch -q --depth=1 origin "$ESKI" && git worktree add -q "$T/eski" "$ESKI" || exit 1
  (cd "$T/eski/enstruman/uygulama" && npm ci --no-audit --no-fund --loglevel=error && npx vite build | tail -1) || exit 1
fi

read -r R CIHAZ <<< "$(xcrun simctl list runtimes -j | python3 -c '
import json, re, sys
r = [x for x in json.load(sys.stdin)["runtimes"] if x.get("isAvailable") and ".iOS-" in x["identifier"] and (x["version"] + ".").startswith(sys.argv[1] + ".")]
r.sort(key=lambda x: [int(p) for p in x["version"].split(".")])
sayi = lambda d: [int(p) for p in re.findall(r"\d+", d["name"])]
for x in reversed(r):
    t = [d for d in x["supportedDeviceTypes"] if re.search(sys.argv[2], d["name"])]
    if t:
        print(x["identifier"], max(t, key=sayi)["identifier"])
        break
else:
    sys.exit("uygun benzetici yok: " + str([[x["version"], [d["name"] for d in x["supportedDeviceTypes"]]] for x in r]))' "$SURUM" "$AYGIT")"
[ -n "$R" ] || exit 1
U=$(xcrun simctl create kabuk "$CIHAZ" "$R") && xcrun simctl boot "$U" && xcrun simctl bootstatus "$U" > /dev/null
echo "== $R ${CIHAZ##*.}, derleme $SDK" | tee "$CIKTI/sonuc.txt"
# Katlanan iPhone'un iki ekranı var; kapalı açılır, dış ekranı "primary" adını taşır.
EKRAN=(); [[ $CIHAZ == *Duo* ]] && EKRAN=(--display=primary)

ac() { # ad, sayfa betiği, en çok saniye
  [[ $BOLUM == *$1* ]] || return 0
  cp -R "$UYG" "$T/$1.app"
  if [ "$1" = eski ]; then
    find "$T/$1.app/public" -mindepth 1 -maxdepth 1 ! -name 'cordova*' ! -name plugins -exec rm -rf {} +
    cp -R "$T/eski/enstruman/uygulama/dist/." "$T/$1.app/public/"
  fi
  # Sayfa betiği uygulamanın kendi betiğinden önce çalışır (modül betikleri sayfa çözülünce başlar).
  python3 - "$T/$1.app" "$BURASI/$2" "$KAT" <<'P'
import plistlib, sys
uyg, betik, kat = sys.argv[1:]
yol = uyg + "/public/index.html"
# kapi.py şifresiz konuşur; mağaza paketinde bu izin yok.
bilgi = plistlib.load(open(uyg + "/Info.plist", "rb"))
bilgi["NSAppTransportSecurity"] = {"NSAllowsLocalNetworking": True}
plistlib.dump(bilgi, open(uyg + "/Info.plist", "wb"))
s = open(yol, encoding="utf8").read()
assert "</body>" in s
open(yol, "w", encoding="utf8").write(s.replace("</body>", f"<script>window.__kat = {kat};</script><script>" + open(betik, encoding="utf8").read() + "</script></body>"))
P
  xcrun simctl install "$U" "$T/$1.app"
  xcrun simctl privacy "$U" grant microphone $PAKET
  xcrun simctl launch --console-pty "$U" $PAKET > "$CIKTI/$1-konsol.txt" 2>&1 &
  local surec=$! son=$((SECONDS + $3 * KAT)) alinan=0 istenen gitti= cikis basladi
  # Betik "KOPRU kare <ad>" yazınca ekran çekilir; "KOPRU arka plan" yazınca 8, "KOPRU uzun çıkış" yazınca 75 saniyeliğine
  # Ayarlar açılır. Çıkışlar önce gelir: yavaş makinede ekran çekmek uzun sürer, sırada bekleyen kareler onları geciktirmesin.
  while [ $SECONDS -lt $son ]; do
    for cikis in "arka plan:8" "uzun çıkış:75"; do
      [[ $gitti == *"${cikis%:*}"* ]] && continue
      grep -aq "KOPRU ${cikis%:*}" "$CIKTI/$1-konsol.txt" || continue
      basladi=$SECONDS
      xcrun simctl launch "$U" com.apple.Preferences > /dev/null; sleep "${cikis#*:}"
      xcrun simctl launch "$U" $PAKET > /dev/null
      gitti="${gitti:+$gitti, }${cikis%:*} $((SECONDS - basladi)) sn"
    done
    istenen=$(grep -ac 'KOPRU kare ' "$CIKTI/$1-konsol.txt")
    if [ "$istenen" -gt "$alinan" ]; then
      alinan=$((alinan + 1))
      xcrun simctl io "$U" screenshot ${EKRAN[@]+"${EKRAN[@]}"} "$CIKTI/$1-$(grep -ao 'KOPRU kare [a-z0-9-]*' "$CIKTI/$1-konsol.txt" | sed -n "${alinan}p" | cut -d' ' -f3).png" > /dev/null 2>&1
      continue
    fi
    grep -aq 'KOPRU bitti' "$CIKTI/$1-konsol.txt" && break
    sleep 0.5
  done
  xcrun simctl io "$U" screenshot ${EKRAN[@]+"${EKRAN[@]}"} "$CIKTI/$1-son.png" > /dev/null 2>&1
  kill "$surec" 2>/dev/null
  { echo "-- $1${gitti:+ ($gitti)}"; grep -a 'KOPRU' "$CIKTI/$1-konsol.txt" | grep -av 'KOPRU kare' | tr -d '\r' | sed 's/.*KOPRU //' || true; grep -aq 'KOPRU bitti' "$CIKTI/$1-konsol.txt" || { echo "KALDI  deneme bitmedi"; tail -15 "$CIKTI/$1-konsol.txt"; ls -t ~/Library/Logs/DiagnosticReports 2>/dev/null | head -3; }; } | tee -a "$CIKTI/sonuc.txt"
  xcrun simctl uninstall "$U" $PAKET
}
python3 "$BURASI/kapi.py" &
KAPI=$!
ac eski satin-alma.js 100
ac yeni satin-alma.js 100
ac ders ders.js 660
ac klavye klavye.js 120
kill "$KAPI"
# WebKit'in seçtiği ses oturumu (kategori ve kip): mikrofon kapalıyken ve açıkken.
xcrun simctl spawn "$U" log show --last 9m --info --debug --style compact --predicate 'subsystem == "com.apple.WebKit" AND eventMessage CONTAINS[c] "category"' 2>/dev/null > "$CIKTI/oturum.txt"
grep -aio 'AudioSession[A-Za-z]*::[^ ]*.*' "$CIKTI/oturum.txt" | sed 's/([0-9A-Fa-fx, ]*)//' | cut -c1-200 | uniq | tail -40
xcrun simctl delete "$U"
cd "$KOK" && if [[ $BOLUM == *eski* ]]; then git worktree remove --force "$T/eski"; fi
[[ $BOLUM == *yeni* ]] || { ! grep -q '^KALDI' "$CIKTI/sonuc.txt"; exit; }
sed -n '/^-- yeni/,$p' "$CIKTI/sonuc.txt" > "$T/yeni.txt"
grep -q 'yanıt geldi' "$T/yeni.txt" && ! grep -q '^KALDI' "$T/yeni.txt"
