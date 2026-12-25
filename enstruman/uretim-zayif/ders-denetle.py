# Üretilen dersleri kodla denetler (yapı, nota aralığı, süre sayısı, sap yeri, akor, ritim ve vurmalı desen, ölçüt sayıları).
#   python3 enstruman/uretim-zayif/ders-denetle.py dersler.json [...]
# enstruman/araclar/ders-denetle.py kopyası; ses aralıklarını uretim-zayif/kaynaklar/ içinden okur. Toplu denetim: denetle.py
# Dosya {"dersler": [...]} ya da doğrudan ders dizisi olabilir. Hata varsa çıkış kodu 1.
# Ezginin doğru ezgi olup olmadığını ve parmak yerlerinin gerçek çalgıya uyduğunu (sap dışında) kod bilemez.
import json, os, pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parent.parent
KATALOG = json.loads((KOK / "web" / "enstrumanlar.json").read_text(encoding="utf-8"))
ENST = {e["id"]: e for e in KATALOG["enstrumanlar"]}
# Aday katalogdaki çalgılar (henüz uygulamada değil) sınanmamış sayılır; ses aralıkları uretim-zayif/kaynaklar/<id>.json'dan okunur.
_aday = KOK / "uretim" / "katalog-aday.json"
for _e in json.loads(_aday.read_text(encoding="utf-8"))["calgilar"] if _aday.exists() else []:
    ENST.setdefault(_e["id"], {**_e, "katman": "aday", "akortlar": []})
HARF = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
DO_MAJOR = {0, 2, 4, 5, 7, 9, 11}
# Duyulan (çıkan) ses aralığı ve varsa sabit ses dizisi. Aralığı burada olmayan ezgili çalgı hata verir:
# yeni çalgı üretime girmeden önce aralığı kaynağından eklenir.
ARALIK = {
    "gitar": ("E2", "E5", None), "bas-gitar": ("E1", "G3", None), "piyano": ("A0", "C8", None),
    "keman": ("G3", "E6", None), "ukulele": ("C4", "A5", None), "baglama": ("G2", "A5", None),
    "blok-flut": ("C5", "D7", None), "kalimba": ("C4", "E6", DO_MAJOR),
    # Başlangıç çalgıları: kaynaklar uretim-zayif/kaynaklar/<id>.json içinde.
    "akordeon": ("F3", "A6", None),
    "cello": ("C2", "A5", None),
    "flut": ("C4", "C7", None),
    "klarnet": ("D3", "Bb6", None),
    "mizika": ("C4", "C7", DO_MAJOR),
    "okarina": ("A4", "F6", None),
    "saksafon": ("Db3", "Ab5", None),
    "san": ("E2", "C6", None),
    "trompet": ("E3", "Bb5", None),
    "ud": ("C2", "F5", None),
}
def _aralik_ekle(yol):
    try:
        v = json.loads(pathlib.Path(yol).read_text(encoding="utf-8"))
        v = v.get("ses_araligi", v)
        if v.get("alt") and v.get("ust"):
            ARALIK.setdefault(v["id"], (v["alt"], v["ust"], DO_MAJOR if v.get("dizi") else None))
    except (OSError, ValueError, KeyError, AttributeError):
        pass


for _y in (KOK / "uretim-zayif" / "kaynaklar").glob("*.json"):
    _aralik_ekle(_y)
if os.environ.get("ARALIK_EK"):
    _aralik_ekle(os.environ["ARALIK_EK"])
TURLER = {"durus", "akort", "nota", "bul", "akor", "ritim", "serbest", "vurmali"}
AKOR = re.compile(r"[A-G](#|b)?(m|7|m7|maj7|sus2|sus4|5)?")


def midi(n):
    m = re.fullmatch(r"([A-G])(#|b)?(-?\d)", n)
    if not m:
        return None
    return 12 * (int(m.group(3)) + 1) + HARF[m.group(1)] + {"#": 1, "b": -1, None: 0}[m.group(2)]


def notalar_denetle(enst, metin, hata):
    for n in metin.split():
        if n == "-":
            continue
        s = midi(n)
        if s is None:
            hata(f"nota okunamadı: {n}")
        elif enst not in ARALIK:
            hata(f"{enst} için ses aralığı tanımlı değil")
            return
        else:
            alt, ust, dizi = ARALIK[enst]
            if not midi(alt) <= s <= midi(ust):
                hata(f"{n} aralık dışında ({alt}-{ust})")
            if dizi and s % 12 not in dizi:
                hata(f"{n} bu çalgının dizisinde yok")


def adim_denetle(enst, a, hata):
    tur = a.get("tur")
    if tur not in TURLER:
        return hata(f"bilinmeyen tür: {tur}")
    for k in ("baslik", "anlatim", "kontrol"):
        if not a.get(k):
            hata(f"{k} boş")
    en = a.get("en") or {}
    for k in ("baslik", "anlatim"):
        if not en.get(k):
            hata(f"en.{k} boş")
    if any("—" in str(v) for v in list(a.values()) + list(en.values())):
        hata("uzun tire var")
    h = a.get("hedef") or {}
    # Duruş adımında telefon dinlemez: telefon raporuna dayanan ölçüt yazılamaz.
    if tur == "durus" and "Raporda" in a.get("kontrol", ""):
        hata("duruş adımında telefon raporu ölçütü")
    # Telefon yalnız tam kurs çalgılarında sınandı: ötekilerde puanlı ölçüt yazılmaz.
    if ENST[enst].get("katman") != "tam" and re.search(r"[Rr]apor|%|\d+ (nota|vuruş)\w* en az|\bsent\b", a.get("kontrol", "")):
        hata("sınanmamış çalgıda puanlı ölçüt")
    if h.get("tempo") is not None and not 30 <= h["tempo"] <= 260:
        hata(f"tempo {h['tempo']}")
    n = h.get("notalar", "").split()
    if tur in ("nota", "bul"):
        if not n:
            return hata("nota yok")
        notalar_denetle(enst, h["notalar"], hata)
        if h.get("sureler"):
            s = h["sureler"].split()
            if len(s) != len(n):
                hata(f"süre sayısı {len(s)}, nota sayısı {len(n)}")
            if any(not re.fullmatch(r"\d+(\.\d+)?", x) or float(x) <= 0 for x in s):
                hata("süre geçersiz")
        if h.get("konum"):
            k = h["konum"].split()
            akort = (ENST[enst].get("akortlar") or [{}])[0].get("teller")
            if len(k) != len(n):
                hata("konum sayısı nota sayısına eşit değil")
            elif akort:
                for nota, yer in zip(n, k):
                    if yer != "-":
                        tel, perde = map(int, yer.split(":")[:2])
                        if not 0 <= tel < len(akort) or midi(akort[tel]) + perde != midi(nota):
                            hata(f"sap yeri tutmuyor: {nota} {yer}")
        # "15 notanın en az 13'ü": sayı hedefteki nota sayısıyla aynı olmalı.
        m = re.search(r"(\d+) notanın en az (\d+)", a.get("kontrol", ""))
        if m and (int(m.group(1)) != len(n) or int(m.group(2)) > len(n)):
            hata(f"ölçüt {m.group(1)} nota diyor, hedefte {len(n)} nota var")
    elif tur == "akor":
        ak = h.get("akorlar", "").split()
        if not ak or not all(AKOR.fullmatch(x) for x in ak):
            hata("akor adı geçersiz")
    elif tur == "ritim":
        v = h.get("vurus", "").split()
        if not v or set(v) - {"A", "Y", "V", "X", "-"}:
            hata("vuruş deseni geçersiz")
    elif tur == "vurmali":
        d = h.get("desen", "").replace(" ", "")
        b = h.get("bolum", 1)
        if not d or set(d) - set("DTKH-"):
            hata("vurmalı desen geçersiz")
        elif len(d) > 64 or len(d) % b:
            hata(f"desen boyu {len(d)}, bölüm {b}")
    if h.get("yer") and not en.get("yer"):
        hata("en.yer boş")


def denetle(dersler):
    hatalar, ids = [], set()
    for d in dersler:
        kim = d.get("id", "?")
        enst = d.get("enstruman")
        if enst not in ENST:
            hatalar.append(f"{kim}: katalogda olmayan çalgı {enst}")
            continue
        if kim in ids or kim != f"{enst}-{d.get('sira')}":
            hatalar.append(f"{kim}: kimlik yinelenmiş ya da sırayla uyumsuz")
        ids.add(kim)
        for k in ("baslik", "en", "alt", "alt_en", "dk", "seviye"):
            if not d.get(k):
                hatalar.append(f"{kim}: {k} boş")
        adimlar = d.get("adimlar") or []
        if not 3 <= len(adimlar) <= 6:
            hatalar.append(f"{kim}: {len(adimlar)} adım")
        for i, a in enumerate(adimlar, 1):
            adim_denetle(enst, a, lambda m: hatalar.append(f"{kim} adım {i}: {m}"))
    return hatalar


if __name__ == "__main__":
    toplam = []
    for yol in sys.argv[1:] or [KOK / "web" / "dersler.json"]:
        v = json.loads(pathlib.Path(yol).read_text(encoding="utf-8"))
        ds = v["dersler"] if isinstance(v, dict) else v
        h = denetle(ds)
        print(f"{yol}: {len(ds)} ders, {sum(len(d.get('adimlar') or []) for d in ds)} adım, {len(h)} hata")
        toplam += h
    print("\n".join(toplam))
    sys.exit(1 if toplam else 0)
