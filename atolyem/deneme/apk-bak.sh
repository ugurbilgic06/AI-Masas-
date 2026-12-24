#!/usr/bin/env bash
# Deneme APK'sını açık öykünücüde dener: ana sayfa koyu ve açık görünümde çizilsin, uygulama kapanmasın.
# Kullanım: bash atolyem/deneme/apk-bak.sh <apk> <çıktı klasörü>
set -u
APK=$1
O=$2
P=com.vardan.atolyem
mkdir -p "$O"
S="$O/sonuc.txt"
: > "$S"
# Öykünücü donarsa adb beklemede kalır: her komut süreyle sınırlı, hangi adımda kalındığı günlüğe yazılır.
ADB=$(command -v adb)
adb() { echo "adb $*" >&2; timeout 90 "$ADB" "$@"; }

adb install "$APK" >> "$S" 2>&1 || { echo "KALDI kurulum" >> "$S"; exit 1; }
adb shell settings put global hide_error_dialogs 1
adb logcat -c

for g in yes no; do
  ad=$([ "$g" = yes ] && echo koyu || echo acik)
  adb shell cmd uimode night "$g"
  adb shell am force-stop "$P"
  adb shell am start -W -n "$P/.MainActivity" > /dev/null
  sleep 30
  adb exec-out screencap -p > "$O/ana-$ad.png"
  if adb shell pidof "$P" > /dev/null; then echo "GEÇTİ $ad: uygulama açık" >> "$S"; else echo "KALDI $ad: uygulama kapalı" >> "$S"; fi
done

adb shell input swipe 540 1700 540 700 500
sleep 6
adb exec-out screencap -p > "$O/asagi.png"
adb logcat -d -v time "*:W" > "$O/logcat.txt"
if grep -A4 -E "FATAL EXCEPTION|ANR in $P|Render process" "$O/logcat.txt" >> "$S"; then echo "KALDI çökme kaydı var" >> "$S"; else echo "GEÇTİ çökme kaydı yok" >> "$S"; fi
adb get-state >> "$S" 2>&1 || echo "KALDI öykünücü kapandı" >> "$S"
cat "$S"
! grep -q '^KALDI' "$S"
