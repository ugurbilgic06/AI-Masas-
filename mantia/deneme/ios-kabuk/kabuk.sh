#!/bin/bash
# Gerçek iOS kabuğunda deneme (macOS, benzetici). Uygulama bir kez derlenir, aynı kabukta sırayla açılır:
#   satin  plan ekranında "Subscribe": seçilen plan gerçek RevenueCat eklentisine ulaşıyor mu (satin-alma.js)
#   okuma  karşılama, doğum haritası, sekmeler, gerçek sunucuyla kısa canlı tarot, kesilen mikrofon, arka plan, kamera (okuma.js)
#   kisa   okuma.js'in okumasız bölümü: form, klavye, sekmeler, dönüşte bağlantı ölçümü (~3 dk; Türkiye'deki Mac'te de olur)
# Kullanım: kabuk.sh çıktı-klasörü iOS-sürümü (ör. 18.6 ya da 26)
#           kabuk.sh çıktı-klasörü derle   yalnız derler: çıktı-klasörü/App.tar.gz
# Ortam: AYGIT (düzenli ifade; yoksa en yeni iPhone Pro), KAT (yavaş makinede süre katsayısı), BOLUM (açılacak denemeler),
#        HAZIR (önceden derlenmiş App.tar.gz: mağaza paketinin SDK'sıyla derlenen uygulama eski iOS'ta böyle denenir).
set -u
BURASI=$(cd "$(dirname "$0")" && pwd)
KOK=$(cd "$BURASI/../.." && pwd)
mkdir -p "$1"
CIKTI=$(cd "$1" && pwd)
SURUM=$2
AYGIT=${AYGIT:-^iPhone [0-9]+ Pro$}
KAT=${KAT:-1}
BOLUM=${BOLUM:-satin okuma}
PAKET=com.vardan.mantia
T=$(mktemp -d)

if [ -n "${HAZIR:-}" ]; then
  mkdir "$T/hazir" && tar -xzf "$HAZIR" -C "$T/hazir" || exit 1
  UYG="$T/hazir/App.app"
else
  cd "$KOK/store-kit" || exit 1
  { npm ci --no-audit --no-fund --loglevel=error && npm run web && npx cap sync ios; } > "$T/hazirlik.txt" 2>&1 || { tail -40 "$T/hazirlik.txt"; exit 1; }
  xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator \
    -destination 'generic/platform=iOS Simulator' -derivedDataPath "$T/dd" ARCHS=arm64 ONLY_ACTIVE_ARCH=NO CODE_SIGNING_ALLOWED=NO build > "$T/derleme.txt" 2>&1 || { tail -40 "$T/derleme.txt"; exit 1; }
  UYG="$T/dd/Build/Products/Debug-iphonesimulator/App.app"
fi
[ -d "$UYG/public" ] || { echo "web klasörü yok"; ls "$UYG"; exit 1; }
SDK=$(plutil -extract DTSDKName raw "$UYG/Info.plist")
if [ "$SURUM" = derle ]; then
  echo "derlendi: $SDK"
  # Yaş sinyalinin çerçevesi iOS 26'dan eski telefonda yok: zayıf bağlanmazsa uygulama orada açılışta kapanır.
  otool -L "$UYG/App" "$UYG"/*.dylib | grep -E 'DeclaredAgeRange|StoreKit' | tee "$T/bag.txt"
  grep DeclaredAgeRange "$T/bag.txt" | grep -qv weak && { echo "KALDI  DeclaredAgeRange zayıf bağlı değil"; exit 1; }
  tar -czf "$CIKTI/App.tar.gz" -C "$(dirname "$UYG")" App.app
  exit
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
U=$(xcrun simctl create mantia-kabuk "$CIHAZ" "$R") && xcrun simctl boot "$U" && xcrun simctl bootstatus "$U" > /dev/null
# Benzetici Mac'in dilini devralır; deneme İngilizce düğmeleri arar.
xcrun simctl spawn "$U" defaults write -g AppleLanguages -array en-US && xcrun simctl spawn "$U" defaults write -g AppleLocale en_US
echo "== $R ${CIHAZ##*.}, derleme $SDK" | tee "$CIKTI/sonuc.txt"
# Katlanan iPhone'un iki ekranı var; kapalı açılır, dış ekranı "primary" adını taşır.
EKRAN=(); [[ $CIHAZ == *Duo* ]] && EKRAN=(--display=primary)

cik() { xcrun simctl launch "$U" com.apple.Preferences > /dev/null; sleep "$1"; xcrun simctl launch "$U" $PAKET > /dev/null; } # saniye
ac() { # ad, sayfa betiği, en çok saniye, sayfaya eklenecek satır
  [[ $BOLUM == *$1* ]] || return 0
  cp -R "$UYG" "$T/$1.app"
  # Sayfa betiği uygulamanın kendi betiğinden önce çalışır (modül betikleri sayfa çözülünce başlar).
  python3 - "$T/$1.app" "$BURASI/$2" "$KAT" "$CIHAZ" "$R" "${4:-}" <<'P'
import plistlib, re, sys
uyg, betik, kat, cihaz, r, ek = sys.argv[1:]
yol = uyg + "/public/index.html"
# kapi.py şifresiz konuşur; mağaza paketinde bu izin yok.
bilgi = plistlib.load(open(uyg + "/Info.plist", "rb"))
bilgi["NSAppTransportSecurity"] = {"NSAllowsLocalNetworking": True}
plistlib.dump(bilgi, open(uyg + "/Info.plist", "wb"))
ipad = re.search(r"iOS-(\d+)", r)[1] if "iPad" in cihaz else 0
s = open(yol, encoding="utf8").read()
assert "</body>" in s
open(yol, "w", encoding="utf8").write(s.replace("</body>", f"<script>window.__kat = {kat}; window.__ipad = {ipad}; {ek}</script><script>" + open(betik, encoding="utf8").read() + "</script></body>"))
P
  xcrun simctl ui "$U" appearance light
  xcrun simctl install "$U" "$T/$1.app"
  xcrun simctl privacy "$U" grant microphone $PAKET
  local kayit="$CIKTI/$1-konsol.txt"
  xcrun simctl launch --console-pty "$U" $PAKET > "$kayit" 2>&1 &
  local surec=$! son=$((SECONDS + $3 * KAT)) yapilan=0 istek
  # Betiğin istekleri sırayla: "kare <ad>" ekran çeker, "karanlik" ve "aydinlik" telefonun görünümünü değiştirir,
  # "arka plan" 8, "uzun cikis" 75 saniyeliğine Ayarlar'ı açar (45 saniyeyi geçen çıkışta okuma kapanır).
  while [ $SECONDS -lt $son ]; do
    istek=$(grep -aoE 'KOPRU (kare [a-z0-9-]+|karanlik|aydinlik|arka plan|uzun cikis)' "$kayit" | sed -n "$((yapilan + 1))p" | cut -d' ' -f2-)
    if [ -n "$istek" ]; then
      yapilan=$((yapilan + 1))
      echo "$(date +%T) $istek" >> "$CIKTI/$1-istekler.txt"
      case $istek in
        kare*) xcrun simctl io "$U" screenshot ${EKRAN[@]+"${EKRAN[@]}"} "$CIKTI/$1-$(printf %02d $yapilan)-${istek#kare }.png" > /dev/null 2>&1 ;;
        karanlik) xcrun simctl ui "$U" appearance dark ;;
        aydinlik) xcrun simctl ui "$U" appearance light ;;
        'arka plan') cik 8 ;;
        'uzun cikis') cik 75 ;;
      esac
      continue
    fi
    grep -aq 'KOPRU bitti' "$kayit" && break
    sleep 0.5
  done
  kill "$surec" 2> /dev/null
  { echo "-- $1"; grep -a 'KOPRU' "$kayit" | grep -avE 'KOPRU (kare|karanlik|aydinlik)' | tr -d '\r' | sed 's/.*KOPRU //'; grep -aq 'KOPRU bitti' "$kayit" || { echo "KALDI  deneme bitmedi"; tail -15 "$kayit"; ls -t ~/Library/Logs/DiagnosticReports 2> /dev/null | head -3; }; } | tee -a "$CIKTI/sonuc.txt"
  xcrun simctl uninstall "$U" $PAKET
}
python3 "$BURASI/kapi.py" &
KAPI=$!
# İlk açılış GitHub'ın yavaş makinesinde 100 saniyeyi geçebiliyor.
ac satin satin-alma.js 240
ac okuma okuma.js 1100
ac kisa okuma.js 420 'window.__kisa = 1;'
kill "$KAPI"
xcrun simctl delete "$U"
! grep -q '^KALDI' "$CIKTI/sonuc.txt"
