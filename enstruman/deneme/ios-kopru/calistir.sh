#!/bin/bash
# Köprü denemesini bu makinedeki iOS benzeticilerinde çalıştırır (en eski iki, en yeni iki sürüm).
# Kullanım (macOS): calistir.sh çıktı.txt; önce enstruman/uygulama içinde npm ci.
set -u
CIKTI=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
cd "$(dirname "$0")"
D=$(mktemp -d)
UYG="$D/Kopru.app"
mkdir -p "$UYG"
UYGULAMA=$(cd ../../uygulama && pwd)
cp giris.js "$UYGULAMA/kopru-giris.tmp.js"
(cd "$UYGULAMA" && npx rolldown kopru-giris.tmp.js --format iife --platform browser --file "$D/kopru.js"; rm -f kopru-giris.tmp.js) || exit 1
{ printf '<!doctype html><meta charset="utf-8"><script>\n'; cat "$D/kopru.js"; printf '\n</script>'; } > "$UYG/kopru.html"
xcodebuild -version
xcrun --sdk iphonesimulator swiftc -parse-as-library -target arm64-apple-ios16.0-simulator kopru.swift -o "$UYG/Kopru" || exit 1
cat > "$UYG/Info.plist" <<'P'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>com.vardan.kopru</string>
<key>CFBundleExecutable</key><string>Kopru</string>
<key>CFBundleName</key><string>Kopru</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>1.0</string>
<key>CFBundleVersion</key><string>1</string>
<key>LSRequiresIPhoneOS</key><true/>
<key>MinimumOSVersion</key><string>16.0</string>
<key>UILaunchScreen</key><dict/>
</dict></plist>
P
codesign -f -s - "$UYG"

: > "$CIKTI"
xcrun simctl list runtimes -j | python3 -c '
import json, sys
r = [x for x in json.load(sys.stdin)["runtimes"] if x.get("isAvailable") and x["identifier"].split(".")[-1].startswith("iOS")]
r.sort(key=lambda x: [int(p) for p in x["version"].split(".")])
print("benzeticiler:", ", ".join(x["version"] for x in r), file=sys.stderr)
sec = r if len(r) <= 4 else r[:2] + r[-2:]
for x in sec:
    t = [d for d in x["supportedDeviceTypes"] if d.get("productFamily", "iPhone") == "iPhone" and "iPhone" in d["name"]]
    print(x["version"], x["identifier"], t[-1]["identifier"])
' > "$D/liste"
while read -r S R T; do
  U=$(xcrun simctl create "kopru-$S" "$T" "$R") || continue
  xcrun simctl boot "$U"; xcrun simctl bootstatus "$U" >/dev/null 2>&1
  xcrun simctl install "$U" "$UYG"
  xcrun simctl launch --console-pty "$U" com.vardan.kopru > "$D/$S.txt" 2>&1 &
  P=$!
  for _ in $(seq 60); do grep -q "KOPRU bitti" "$D/$S.txt" && break; sleep 1; done
  kill "$P" 2>/dev/null
  { echo "== iOS $S (${T##*.})"; grep KOPRU "$D/$S.txt" | tr -d '\r' || { echo "yanıt yok"; tail -5 "$D/$S.txt"; }; } | tee -a "$CIKTI"
  xcrun simctl shutdown "$U"; xcrun simctl delete "$U"
done < "$D/liste"
