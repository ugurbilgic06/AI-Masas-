# Tarot destesinin uygulama resimlerini hazırlar: src/okuma/deste/<kart>.webp (kart kimlikleri src/okuma/tarot.ts'te).
# Kaynaklar 832×1248 çizimlerdir (yapay zekâ üretimi, Mantia'ya özel) ve depoda durmaz: Vardan proje dosyaları,
# mantia/tarot-destesi/. Kullanım: python3 araclar/deste-hazirla.py <kaynak klasörü> [çıktı klasörü]
import sys
from pathlib import Path

from PIL import Image

ORAN = 0.61  # kartın eni / boyu (TarotKarti.svelte)
EN = 480  # en büyük kart 14rem; 2x ekranda birebir, 3x ekranda gözle ayırt edilmez
KALITE = 64
# Kenar payıyla çizilmiş kartlar: resmin kendisi (sol, üst, sağ, alt).
ICERIK = {
    "queen-of-cups": (38, 38, 794, 1208),
    "seven-of-swords": (38, 38, 794, 1210),
    "world": (38, 56, 794, 1210),
}

kaynak = Path(sys.argv[1])
cikti = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).parent.parent / "src/okuma/deste"
cikti.mkdir(parents=True, exist_ok=True)
toplam = 0
for dosya in sorted(kaynak.glob("*.jpg")):
    resim = Image.open(dosya).convert("RGB")
    sol, ust, sag, alt = ICERIK.get(dosya.stem, (0, 0, *resim.size))
    en, boy = sag - sol, alt - ust
    if en / boy > ORAN:
        pay = (en - boy * ORAN) / 2
        sol, sag = sol + pay, sag - pay
    else:
        pay = (boy - en / ORAN) / 2
        ust, alt = ust + pay, alt - pay
    hedef = cikti / f"{dosya.stem}.webp"
    resim.resize((EN, round(EN / ORAN)), Image.LANCZOS, box=(sol, ust, sag, alt)).save(hedef, quality=KALITE, method=6)
    toplam += hedef.stat().st_size
print(f"{len(list(cikti.glob('*.webp')))} kart, {toplam / 1e6:.1f} MB")
