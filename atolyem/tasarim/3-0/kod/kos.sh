#!/bin/zsh
# Kullanım (depo kökünde): zsh atolyem/tasarim/3-0/kod/kos.sh 1-temel 2-ana 3-proje 4-ders 5-abonelik
# Her görevi Codex'e yaptırır, denetler (bir kez düzelttirir), depoya işler. Durum: kod/cikti/durum
C=${CODEX:-/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex}
K=atolyem/tasarim/3-0/kod; mkdir -p $K/cikti
denetle() { (cd atolyem/uygulama && npm run kontrol && npm run build) > $K/cikti/$1.kontrol 2>&1; }
codexe() { # görev-adı istem-dosyası
  local -a resim; while read -r f; do resim+=(-i $f); done < $K/$1.gorsel
  $C exec --skip-git-repo-check -s workspace-write --effort high $resim -o $K/cikti/$1.md - < $2 >> $K/cikti/$1.log 2>&1
}
for g in "$@"; do
  [ -f $K/cikti/DUR ] && break
  echo "$g başladı $(date '+%H:%M')" >> $K/cikti/durum
  cat $K/ortak.md $K/$g.md > $K/cikti/$g.istem
  codexe $g $K/cikti/$g.istem
  if ! denetle $g; then
    { cat $K/cikti/$g.istem; echo; echo "Bu görev yapıldı ama denetim geçmiyor. Aşağıdaki hataları düzelt:"; tail -80 $K/cikti/$g.kontrol; } > $K/cikti/$g.duzelt
    codexe $g $K/cikti/$g.duzelt
    if ! denetle $g; then echo "$g BOZUK $(date '+%H:%M')" >> $K/cikti/durum; exit 1; fi
  fi
  git add -A atolyem/uygulama && git commit -qm "Atölyem 3.0: $g (Codex) [skip ci]"
  echo "$g TAMAM $(date '+%H:%M')" >> $K/cikti/durum
done
echo "BİTTİ $(date '+%H:%M')" >> $K/cikti/durum
