#!/bin/zsh
# Bu klasördeki işleri Codex'le koşar. Kullanım: zsh kos.sh [eşzamanlı] [süzgeç]   örnek: zsh kos.sh 6 t-
# Yanıt cikti/<iş>.json, günlük gunluk/<iş>.log. Yanıtı olan iş yeniden koşmaz. Durdurmak için: touch DUR
cd "${0:a:h}" || exit 1
export LC_ALL=en_US.UTF-8 CX="${CX:-/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex}"
mkdir -p cikti gunluk bos
cat > bir.sh <<'B'
a="$1"; t="${a%%-*}"; [ -e DUR ] && exit 0; [ -s "cikti/$a.json" ] && exit 0
g=$(paste -sd, "is/$a.gorsel"); g="$PWD/${g//,/,$PWD/}"
"$CX" exec --skip-git-repo-check --sandbox read-only -C "$PWD/bos" -m gpt-6.3-astra -c model_reasoning_effort='"high"' --image "$g" --output-schema "$PWD/sema-$t.json" -o "$PWD/cikti/$a.gecici" - < "is/$a.md" > "gunluk/$a.log" 2>&1
s=$?; [ -s "cikti/$a.gecici" ] && mv "cikti/$a.gecici" "cikti/$a.json"; echo "$(date +%H:%M:%S) $a cikis=$s boyut=$(wc -c < cikti/$a.json 2>/dev/null)"
B
ls is/*.md | sed 's|is/||;s|\.md$||' | grep -- "${2:-.}" | xargs -P "${1:-6}" -I{} zsh bir.sh {}
echo "bitti: $(ls cikti/*.json 2>/dev/null | wc -l) yanit"
