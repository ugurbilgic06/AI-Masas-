#!/usr/bin/env python3
"""Mantia'nın pakete giren gök ve şehir verisini hazırlar (bir kez çalıştırılır, çıktılar depoda durur).

Kaynaklar (indirip yolu argüman olarak verin):
  --sehir  geonamescache wheel'i (PyPI, geonamescache 3.0.2) içindeki data/cities15000.json
           GeoNames verisi, CC BY 4.0 (https://www.geonames.org). Uygulamada atıf: Hesap > Kaynaklar.
  --yildiz d3-celestial 0.7.35 (npm, BSD-3-Clause, (c) 2015 Olaf Frohn) data/ klasörü
           stars.6.json (Hipparcos numaralı yıldızlar), constellations.lines.json, constellations.json, starnames.json

Çıktılar: uygulama/src/gok/veri/sehirler.json, yildizlar.json, takimyildizlar.json
"""
import argparse, json, math, os, unicodedata

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIKTI = os.path.join(KOK, "uygulama", "src", "gok", "veri")


def sade(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()


def sehirler(yol):
    d = json.load(open(yol, encoding="utf-8"))
    tzler = sorted({c["timezone"] for c in d.values() if c.get("timezone")})
    tzi = {t: i for i, t in enumerate(tzler)}
    satirlar = []
    for c in d.values():
        if not c.get("timezone"):
            continue
        ad = c["name"].strip()
        # ABD'de eyalet kodu gösterilir (Springfield, IL); diğer ülkelerde yalnız ülke.
        a1 = c.get("admin1code") or ""
        a1 = a1 if c["countrycode"] == "US" and len(a1) == 2 else ""
        # Nüfus aramada sıralama içindir: binlik, en az 1.
        satirlar.append([ad, c["countrycode"], a1, round(c["latitude"], 3), round(c["longitude"], 3), tzi[c["timezone"]], max(1, round(c["population"] / 1000))])
    satirlar.sort(key=lambda s: -s[6])
    json.dump({"kaynak": "GeoNames cities15000 (CC BY 4.0), geonamescache 3.0.2", "tz": tzler, "s": satirlar}, open(os.path.join(CIKTI, "sehirler.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    return len(satirlar), len(tzler)


def yildizlar(klasor, kadir=5.2):
    st = json.load(open(os.path.join(klasor, "stars.6.json"), encoding="utf-8"))
    adlar = json.load(open(os.path.join(klasor, "starnames.json"), encoding="utf-8"))
    liste = []
    for f in st["features"]:
        mag = f["properties"]["mag"]
        if mag > kadir:
            continue
        ra, dec = f["geometry"]["coordinates"]
        hip = str(f["id"])
        ad = (adlar.get(hip) or {}).get("name") or ""
        # [sağ açıklık (derece, 0-360), dik açıklık, kadir, B-V renk indeksi, özel ad]
        bv = f["properties"].get("bv")
        try:
            bv = round(float(bv), 2)
        except (TypeError, ValueError):
            bv = 0.6
        liste.append([round(ra % 360, 3), round(dec, 3), round(mag, 2), bv, ad if mag <= 2.6 else ""])
    liste.sort(key=lambda s: s[2])
    gorulen = set()
    for s in liste:  # bir ad iki yıldızda olmasın (Alnair: α Gru ve ζ Cen); parlak olan kalır, harita etiketleri ada göre anahtarlanır
        if s[4] in gorulen:
            s[4] = ""
        elif s[4]:
            gorulen.add(s[4])
    hatlar = json.load(open(os.path.join(klasor, "constellations.lines.json"), encoding="utf-8"))
    tk = json.load(open(os.path.join(klasor, "constellations.json"), encoding="utf-8"))
    # Serpens iki parça: iki dosyada da iki "Ser" kaydı var (önce Caput, sonra Cauda). Sırayla eşlenir ve kimlik tekil
    # yapılır (Ser1, Ser2); haritadaki döngüler kimliğe göre anahtarlanır, aynı kimlik ekranı düşürür.
    isimler, konum = {}, {}
    for f in tk["features"]:
        isimler.setdefault(f["id"], []).append(f["properties"])
        konum.setdefault(f["id"], []).append(f["geometry"]["coordinates"])
    sira = {}
    tak = []
    for f in hatlar["features"]:
        cid = f["id"]
        n = sira[cid] = sira.get(cid, -1) + 1
        cizgiler = [[[round(p[0] % 360, 2), round(p[1], 2)] for p in hat] for hat in f["geometry"]["coordinates"]]
        adlar = isimler.get(cid, [{}])
        konumlar = konum.get(cid, [[0, 0]])
        p = adlar[min(n, len(adlar) - 1)]
        k = konumlar[min(n, len(konumlar) - 1)]
        tekil = f"{cid}{n + 1}" if len(adlar) > 1 else cid
        tak.append({"id": tekil, "ad": p.get("name", cid), "k": [round(k[0] % 360, 2), round(k[1], 2)], "h": cizgiler})
    json.dump({"kaynak": "d3-celestial 0.7.35 (BSD-3-Clause, (c) 2015 Olaf Frohn); Hipparcos", "y": liste}, open(os.path.join(CIKTI, "yildizlar.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    json.dump({"kaynak": "d3-celestial 0.7.35 (BSD-3-Clause, (c) 2015 Olaf Frohn)", "t": tak}, open(os.path.join(CIKTI, "takimyildizlar.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    return len(liste), len(tak)


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--sehir")
    a.add_argument("--yildiz")
    g = a.parse_args()
    os.makedirs(CIKTI, exist_ok=True)
    if g.sehir:
        print("şehirler", sehirler(g.sehir))
    if g.yildiz:
        print("yıldızlar, takımyıldızlar", yildizlar(g.yildiz))
