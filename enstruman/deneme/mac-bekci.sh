#!/usr/bin/env bash
# Mac bekçisi. GitHub boş Mac bulamayınca işi 15-30 dakika sonra düşürür, çalıştırma "failed" biter ve hata postası gider
# (21-22 Ara 2026: 23 postanın 4'ü yalnız bu yüzdendi). Bekçi aynı çalıştırmada küçük bir Linux işidir: öbür işler bitmiş,
# geriye yalnız makine bekleyen işler kalmışsa ve 12 dakikadır bekliyorlarsa "iptal=evet" yazar; iş akışının sonraki adımı
# çalıştırmayı iptal eder. İptal edilen çalıştırmanın postası gitmez, neden özette kalır.
# Gerçek derleme işi düşmüşse karışmaz: çalıştırma kırmızı biter.
# Atölyem ve Mantia'daki betiğin aynısıdır (mantia/deneme/mac-bekci.sh).
# Kullanım: bash enstruman/deneme/mac-bekci.sh "<bekçi işinin adı>" "<gerçek derleme işlerinin adları, | ile>"
set -euo pipefail
BEN="$1" GERCEK="${2:-}" SINIR="${SINIR_SN:-720}" ARA="${ARA_SN:-30}"
YOL="repos/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/attempts/$GITHUB_RUN_ATTEMPT/jobs?per_page=100"
biten=0
while sleep "$ARA"; do
  KARAR=$(gh api "$YOL" | jq -r --arg ben "$BEN" --arg gercek "$GERCEK" --argjson sinir "$SINIR" '
    [.jobs[] | select(.name != $ben)] as $is
    | [$is[] | select(.status == "completed" and .conclusion == "failure" and (.name as $a | $gercek | split("|") | index($a)))] as $kirik
    # Makine bekleyen ya da GitHub makine bulamadan düşürdüğü işler
    | [$is[] | select((.runner_name // "") == "" and (.status == "queued" or (.status == "completed" and .conclusion == "cancelled")))] as $makinesiz
    | [$is[] | select(.status != "completed" and .status != "queued")] as $suren
    | if ($kirik | length) > 0 then "birak"
      elif ($suren | length) > 0 then "bekle"
      elif ($makinesiz | length) > 0 then
        if all($makinesiz[]; .status == "completed" or (now - (.created_at | fromdateiso8601)) >= $sinir)
        then "iptal " + ([$makinesiz[].name] | join(", ")) else "bekle" end
      else "bitti" end') || { echo "GitHub yanıt vermedi, yeniden sorulacak"; continue; }
  echo "$(date -u +%H:%M:%S) $KARAR"
  case "$KARAR" in
    birak) exit 0 ;;
    # Bir işin bitmesiyle ondan sonrakinin sıraya girmesi arasında liste boş görünebilir: iki kez üst üste bakılır.
    bitti) biten=$((biten + 1)); [ "$biten" -ge 2 ] && exit 0 ;;
    iptal*)
      { echo "### Boş Mac bulunamadı, çalıştırma iptal edildi"; echo "Bekleyen iş: ${KARAR#iptal }. Kusur değil; yeniden başlatılır."; } >> "$GITHUB_STEP_SUMMARY"
      echo "::warning title=Boş Mac yok::${KARAR#iptal } makine alamadı; yeniden başlatılmalı"
      echo "iptal=evet" >> "$GITHUB_OUTPUT"
      exit 0 ;;
    *) biten=0 ;;
  esac
done
