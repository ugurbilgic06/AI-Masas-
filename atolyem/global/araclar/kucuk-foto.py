#!/usr/bin/env python3
"""Site listelerindeki küçük proje fotoğrafları (64 px görünür, 192×192 dosya).

Büyük fotoğrafta iş küçük kalıyor ve dosya ağır (900×900, ~170 KB). Bu betik işin bulunduğu kareyi ahşap zeminden
renk farkıyla bulur, oraya yakın keser ve ~10 KB'lık dosyayı yazar. Yeni fotoğraf eklenince yeniden çalıştırılır:
    python3 atolyem/global/araclar/kucuk-foto.py            # eksik olanları üretir
    python3 atolyem/global/araclar/kucuk-foto.py --hepsi    # hepsini yeniden üretir
Kesim beğenilmezse ELLE sözlüğüne (orta x, orta y, kenar; 0-1 arası) yazılır.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

KOK = Path(__file__).resolve().parents[2]
# (büyükler, küçükler, dosya adının eki). My Workshop sunucusu yalnız /projects/<ad>.jpg yolunu açar, orada alt klasör olmaz.
KLASORLER = [(KOK / "web/projeler", KOK / "web/projeler/kucuk", ""), (KOK / "global/site/projects", KOK / "global/site/projects", "-small")]
ATLA = {"live-lesson"}  # ana sayfadaki ders ekranı
BOY = 192
ELLE = {
    "amigurumi-cilek": (0.366, 0.593, 0.30),
    "amigurumi-top": (0.430, 0.523, 0.34),
    "amigurumi-civciv": (0.501, 0.525, 0.38),
    "amigurumi-mantar": (0.489, 0.506, 0.42),
    "boncuk-canta-susu": (0.450, 0.510, 0.50),
    "boncuk-isim-bileklik": (0.490, 0.516, 0.42),
    "kil-kalp-anahtarlik": (0.508, 0.517, 0.40),
    "kil-kupe": (0.399, 0.537, 0.42),
    "nakis-bas-harf": (0.466, 0.518, 0.46),
    "sis-ilk-orgu": (0.473, 0.573, 0.56),
    "sis-lastik-orgu": (0.472, 0.569, 0.50),
    "tig-cicek-motifi": (0.452, 0.523, 0.46),
    "tig-fiyonk": (0.434, 0.517, 0.40),
    "tig-kalp-anahtarlik": (0.469, 0.530, 0.38),
    "tig-lale": (0.454, 0.509, 0.44),
    "tig-sac-lastigi": (0.435, 0.564, 0.40),
    "tig-yilbasi-yildizi": (0.371, 0.624, 0.36),
    "utu-boncugu-cilek": (0.690, 0.680, 0.34),
}


def kare(im):
    """İşin bulunduğu kare: (sol, üst, kenar), 0-1 arası."""
    k = im.resize((90, 90), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1))
    lab = np.asarray(k.convert("LAB")).astype(int)
    kenar = np.concatenate([lab[:8].reshape(-1, 3), lab[-8:].reshape(-1, 3), lab[:, :8].reshape(-1, 3), lab[:, -8:].reshape(-1, 3)])
    zemin = np.median(kenar, axis=0)
    fark = np.abs(lab - zemin) @ np.array([0.5, 1.4, 1.4])
    # Ortadaki iş, kenardaki ip yumağı ve aletten önemlidir.
    y, x = np.mgrid[0:90, 0:90]
    agirlik = np.exp(-(((x - 44.5) / 34) ** 2 + ((y - 44.5) / 34) ** 2))
    puan = np.clip(fark - 14, 0, 60) * agirlik
    if puan.sum() < 200:
        return 0.15, 0.15, 0.7
    toplam = puan.sum()
    ox, oy = (puan * x).sum() / toplam, (puan * y).sum() / toplam
    yari = 1.9 * max(np.sqrt((puan * (x - ox) ** 2).sum() / toplam), np.sqrt((puan * (y - oy) ** 2).sum() / toplam))
    boy = float(np.clip(2 * yari / 90, 0.46, 0.86))
    return float(np.clip(ox / 90 - boy / 2, 0, 1 - boy)), float(np.clip(oy / 90 - boy / 2, 0, 1 - boy)), boy


def main():
    hepsi = "--hepsi" in sys.argv
    for kaynak, hedef, ek in KLASORLER:
        hedef.mkdir(exist_ok=True)
        yazilan = 0
        for yol in sorted(kaynak.glob("*.jpg")):
            if yol.stem in ATLA or yol.stem.endswith("-small"):
                continue
            cikti = hedef / f"{yol.stem}{ek}.jpg"
            if cikti.exists() and not hepsi:
                continue
            im = Image.open(yol).convert("RGB")
            if yol.stem in ELLE:
                ox, oy, boy = ELLE[yol.stem]
                sol, ust = min(max(ox - boy / 2, 0), 1 - boy), min(max(oy - boy / 2, 0), 1 - boy)
            else:
                sol, ust, boy = kare(im)
            w, h = im.size
            n = min(w, h)
            kutu = [round(v) for v in (sol * n, ust * n, (sol + boy) * n, (ust + boy) * n)]
            im.crop(kutu).resize((BOY, BOY), Image.LANCZOS).save(cikti, quality=80, optimize=True, progressive=True)
            yazilan += 1
        print(f"{hedef.relative_to(KOK)}: {yazilan} yazıldı, toplam {sum(f.stat().st_size for f in hedef.glob(f'*{ek}.jpg')) // 1024} KB")


main()
