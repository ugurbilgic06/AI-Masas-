#!/bin/bash
# Android 17 öykünücüsündeki güncel WebView'u (ve kullandığı ortak kitaplığı) klasöre alır. Eski Android görüntülerinin
# WebView'u yıllar öncesinden kalmadır; gerçek telefonlarda Play günceller. Alınan paketler eski öykünücülere kurulur
# (android-acilis.mjs, WEBVIEW ortam değişkeni). Kullanım: webview-al.sh klasör
set -eu
K=$1
mkdir -p "$K"
adb root > /dev/null || true
adb wait-for-device
adb shell dumpsys webviewupdate | grep -i 'current webview' || true
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
T=$(mktemp -d)
i=0
for y in $(adb shell "find /product /system /system_ext /data/app -name '*.apk' 2>/dev/null | grep -iE 'webview|trichrome'" | tr -d '\r'); do
  i=$((i + 1))
  adb pull -q "$y" "$T/$i.apk" 2>/dev/null || adb pull "$y" "$T/$i.apk" > /dev/null
  B=$("$BT/aapt2" dump badging "$T/$i.apk" 2>/dev/null || true)
  AD=$(sed -nE "s/^package: name='([^']+)'.*/\1/p" <<< "$B")
  echo "$y $(stat -c %s "$T/$i.apk") bayt $(sed -nE "s/^package: name='([^']+)' versionCode='([^']*)' versionName='([^']*)'.*/\1 \2 \3/p" <<< "$B") $(grep -E '^(sdkVersion|minSdkVersion)' <<< "$B" || true)"
  # Yer tutucu (stub) paketler küçüktür; asıl paket en büyüğüdür.
  case "$AD" in
    *trichromelibrary*) H="$K/1-kitaplik.apk" ;;
    *webview*) H="$K/2-webview.apk" ;;
    *) continue ;;
  esac
  if [ ! -f "$H" ] || [ "$(stat -c %s "$T/$i.apk")" -gt "$(stat -c %s "$H")" ]; then cp "$T/$i.apk" "$H"; fi
done
ls -la "$K"
[ -f "$K/2-webview.apk" ]
