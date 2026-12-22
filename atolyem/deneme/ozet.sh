#!/usr/bin/env bash
# Deneme işinin sonucunu çalıştırmanın özetine yazar. Deneme işleri (continue-on-error) düşse de çalıştırma yeşil biter ve
# hata postası gitmez; kalan denetim burada ve uyarı satırında görünür.
# Kullanım: bash atolyem/deneme/ozet.sh "<ad>" "<job.status>" <sonuc.txt>
set -uo pipefail
AD="$1" DURUM="$2" DOSYA="${3:-}"
kalan() { [ -s "$DOSYA" ] && grep -aE '^KALDI|bu makinede yok' "$DOSYA"; }
if [ "$DURUM" = success ]; then
  echo "### $AD: geçti" >> "$GITHUB_STEP_SUMMARY"
else
  { echo "### $AD: KALDI"; echo '```'; kalan || echo "denetimden önce durdu, iş kaydına bak"; echo '```'; } >> "$GITHUB_STEP_SUMMARY"
  echo "::warning title=Deneme kaldı::$AD: $( { kalan || echo "denetimden önce durdu"; } | head -1 | cut -c1-200)"
fi
