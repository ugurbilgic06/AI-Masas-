#!/usr/bin/env python3
"""Uygulama kataloğu ile aday kataloğu denetler; elle bakılan 100 kayıtta bulunan yanlışların aynısını arar.

Kullanım: python3 enstruman/uretim-denetim/katalog-denetle.py [enstrumanlar.json] [katalog-aday.json] [--yaz]
--yaz: aday kaydın düzeltmelerini katalog-aday-duzeltme.json dosyasına yazar (uretim/ klasörüne dokunmaz).
Çıkış kodu uygulama kataloğunda yanlış varsa 1'dir; aday katalog henüz okunmadığı için yalnız listelenir.
"""
import json
import re
import sys
from collections import Counter
from pathlib import Path

KOK = Path(__file__).resolve().parents[1]
YOLLAR = [a for a in sys.argv[1:] if not a.startswith("--")]
UYGULAMA = Path(YOLLAR[0]) if YOLLAR else KOK / "web/enstrumanlar.json"
ADAY = Path(YOLLAR[1]) if len(YOLLAR) > 1 else KOK / "uretim/katalog-aday.json"

# Serbest kamışlılar: kamış bir çerçevenin içinde titreşir (mızıka, akordeon, sheng). Uygulamanın "kamisli" ailesi bunlardır.
# Zurna, gayda, arghul gibi kamışlı borular uygulamada "tahta" ailesindedir. Yeni bir serbest kamışlı eklenince buraya yazılır.
SERBEST = set(
    "akordeon armonyum bandoneon mizika hulusi khaen concertina sheng melodica bayan garmon sho bawu trikiti shruti-box "
    "saenghwang sompoton yu keluri couesnophone accordina georgian-accordion".split()
)
# Aday katalogdaki bölge adlarının uygulamadaki karşılığı. "dunya" tek bölge değildir, elle seçilir.
BOLGE = {"orta-asya": "iran", "okyanusya": "kuzey-amerika"}
# Gürcü çalgıları: uygulamada "Anadolu ve Kafkasya" bölgesi var, panduri ve salamuri orada.
KAFKASYA = {"chuniri", "chonguri", "changi", "doli", "panduri", "salamuri", "pilili", "georgian-accordion"}
ULKE = {
    "TR": "anadolu avrupa arap", "AZ": "anadolu iran", "AM": "anadolu iran", "GE": "anadolu", "BG": "anadolu avrupa", "MK": "anadolu avrupa",
    "GR": "avrupa anadolu", "EG": "arap anadolu", "MA": "arap anadolu", "SY": "arap anadolu", "LB": "arap anadolu", "DZ": "arap anadolu",
    "IQ": "arap iran", "SA": "arap", "JO": "arap", "AE": "arap", "IR": "iran anadolu", "TM": "iran", "UZ": "iran", "TJ": "iran", "KZ": "iran",
    "KG": "iran", "AF": "iran", "IN": "guney-asya", "PK": "guney-asya", "CN": "cin", "JP": "japonya-kore", "KR": "japonya-kore",
    "VN": "guneydogu-asya", "ID": "guneydogu-asya", "LA": "guneydogu-asya", "TH": "guneydogu-asya", "PH": "guneydogu-asya", "RU": "avrupa",
    "FI": "avrupa", "HU": "avrupa", "GB": "avrupa", "IE": "avrupa", "PT": "avrupa latin", "BO": "latin", "PE": "latin", "VE": "latin", "PR": "latin",
    "BR": "latin", "CU": "latin", "AR": "latin", "UY": "latin", "GT": "latin", "MX": "latin", "TT": "latin", "ML": "afrika", "SN": "afrika",
    "GM": "afrika", "GN": "afrika", "ET": "afrika", "ER": "afrika", "NG": "afrika", "GH": "afrika", "ZW": "afrika", "BF": "afrika",
    "AU": "kuzey-amerika", "US": "kuzey-amerika",
}
SAYI = {"tek": 1, "bir": 1, "iki": 2, "üç": 3, "dört": 4, "beş": 5, "altı": 6, "yedi": 7, "sekiz": 8, "on": 10, "on iki": 12}
SAYI_EN = {"one": 1, "single": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "ten": 10, "twelve": 12}
TEL = re.compile(r"\b(tek|iki|üç|dört|beş|altı|yedi|sekiz|on iki|on|\d+)\s+(çift\s+)?(?:kalın\s+)?tel", re.I)
TEL_EN = re.compile(r"\b(one|single|two|three|four|five|six|seven|eight|ten|twelve|\d+)[- ](pairs? of |courses? of |double )?string", re.I)
# Aynı adla iki ayrı çalgı: ülkelerden biri bu listedeyse metin öteki çalgıyı da anmalı.
AYNI_AD = {"cuatro": ("PR", r"Porto Riko")}
# Her akort iki kaynakla karşılaştırıldı (rapordaki akort tablosu).
AKORT = {
    "gitar/standart": "E2 A2 D3 G3 B3 E4", "gitar/drop-d": "D2 A2 D3 G3 B3 E4", "bas-gitar/standart": "E1 A1 D2 G2", "ukulele/standart": "G4 C4 E4 A4",
    "baglama/bozuk": "A3 D3 G3", "mandolin/standart": "G3 D4 A4 E5", "banjo/acik-sol": "G4 D3 G3 B3 D4", "keman/standart": "G3 D4 A4 E5",
    "viyola/standart": "C3 G3 D4 A4", "cello/standart": "C2 G2 D3 A3", "kontrbas/standart": "E1 A1 D2 G2",
}


def kucuk(metin):
    return metin.replace("I", "ı").replace("İ", "i").lower()


def tel_sayilari(metin, kalip, sozluk):
    """Metindeki tel sayıları: çift teller iki sayılır, iki biçimi de kabul edilir (5 çift = 10 tel)."""
    cikti = []
    for m in kalip.finditer(kucuk(metin) if sozluk is SAYI else metin.lower()):
        n = sozluk.get(m[1]) or int(m[1])
        cikti.append({n, 2 * n} if m[2] else {n})
    return cikti


def uygulama_denetle(d):
    hata, uyari = [], []
    aile, bolge = {x["id"] for x in d["aileler"]}, {x["id"] for x in d["bolgeler"]}
    sistem = {x["id"] for x in d["sistemler"]} | {None}
    for e in d["enstrumanlar"]:
        i, metin = e["id"], f'{e["alt"]} {e.get("tanit") or ""}'
        k = kucuk(metin)
        if e["aile"] not in aile:
            hata.append(f"{i}: aile yok: {e['aile']}")
        if e["bolge"] not in bolge and e["aile"] != "ses":
            hata.append(f"{i}: bölge yok: {e['bolge']}")
        if e.get("sistem") not in sistem:
            hata.append(f"{i}: ses sistemi yok: {e['sistem']}")
        for u in e.get("ulke") or []:
            if u not in ULKE:
                uyari.append(f"{i}: ülke kodu tanınmıyor: {u}")
            elif e["bolge"] not in ULKE[u].split():
                hata.append(f"{i}: {u} ülkesi {e['bolge']} bölgesinde değil")
        if (e["aile"] == "kamisli") != (i in SERBEST):
            hata.append(f"{i}: aile {e['aile']}, serbest kamışlı listesiyle uyuşmuyor")
        if re.search(r"(?:tek|çift|serbest) kamışlı[^.;]*flüt", k):
            hata.append(f"{i}: kamışlı çalgıya flüt deniyor")
        if e["aile"] in ("tahta", "kamisli") and re.search(r"dudak(?:la)? titre|dudak titreşimi", k):
            uyari.append(f"{i}: dudakla çalınıyor ama aile {e['aile']}")
        if i in AYNI_AD and AYNI_AD[i][0] in (e.get("ulke") or []) and not re.search(AYNI_AD[i][1], metin):
            hata.append(f"{i}: {AYNI_AD[i][0]} listede ama metin o ülkenin ayrı çalgısını anmıyor")
        teller = tel_sayilari(metin, TEL, SAYI) + tel_sayilari(e.get("alt_en") or "", TEL_EN, SAYI_EN)
        for a in e.get("akortlar") or []:
            teller += [{len(a["teller"]), 2 * len(a["teller"])}] if i != "baglama" else []
        if teller and not set.intersection(*teller):
            # Setarın adı "üç telli" demektir, bugün dört teli var: metin ikisini de söyler.
            (uyari if i == "setar" else hata).append(f"{i}: tel sayısı tutmuyor: {[sorted(t) for t in teller]}")
        if i == "okarina" and "bir oktav kadar" in k:
            hata.append(f"{i}: 10-12 delikli okarina bir oktavı aşar (A4-F6)")
    for e in d["enstrumanlar"]:
        for a in e.get("akortlar") or []:
            bekle = AKORT.get(f"{e['id']}/{a['id']}")
            if bekle is None:
                uyari.append(f"{e['id']}: {a['id']} akordu kaynakla karşılaştırılmadı")
            elif " ".join(a["teller"]) != bekle:
                hata.append(f"{e['id']}: {a['id']} akordu {' '.join(a['teller'])}, kaynakta {bekle}")
    return hata, uyari


def aday_denetle(d, uygulama):
    aile, bolge = {x["id"] for x in uygulama["aileler"]}, {x["id"] for x in uygulama["bolgeler"]}
    duzelt, elle = {}, []
    for e in d["calgilar"]:
        i, yeni = e["id"], {}
        if e["aile"] == "kamisli" and i not in SERBEST:
            yeni["aile"] = "tahta"
        elif e["aile"] not in aile:
            elle.append(f"{i}: aile uygulamada yok: {e['aile']}")
        if i in KAFKASYA and e["bolge"] != "anadolu":
            yeni["bolge"] = "anadolu"
        elif e["bolge"] in BOLGE:
            yeni["bolge"] = BOLGE[e["bolge"]]
        elif e["bolge"] not in bolge:
            elle.append(f"{i}: bölge uygulamada yok: {e['bolge']}")
        if e["aile"] == "ezgili" and e["ses"] == "vurmali":
            elle.append(f"{i}: ses alanı ezgili çalgıda vurmali: tek ya da cok olmalı")
        if yeni:
            duzelt[i] = yeni
    return duzelt, elle


def main():
    u = json.loads(UYGULAMA.read_text(encoding="utf-8"))
    hata, uyari = uygulama_denetle(u)
    print(f"uygulama kataloğu: {len(u['enstrumanlar'])} çalgı, {len(hata)} yanlış, {len(uyari)} uyarı")
    for x in hata:
        print("  YANLIŞ", x)
    for x in uyari:
        print("  uyarı ", x)
    if ADAY.exists():
        duzelt, elle = aday_denetle(json.loads(ADAY.read_text(encoding="utf-8")), u)
        say = Counter(k for d in duzelt.values() for k in d)
        print(f"aday katalog: {len(duzelt)} kayıtta düzeltme {dict(say)}, {len(elle)} kayıt elle seçilecek")
        print("  elle:", dict(Counter(x.split(": ", 1)[1] for x in elle)))
        if "--yaz" in sys.argv:
            hedef = Path(__file__).with_name("katalog-aday-duzeltme.json")
            hedef.write_text(json.dumps({"kaynak": "uretim/katalog-aday.json", "surum": "2026-12-25", "duzeltme": duzelt, "elle": elle}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            print("  yazıldı:", hedef.name)
    return 1 if hata else 0


if __name__ == "__main__":
    sys.exit(main())
