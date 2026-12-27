# Dersin kendi içindeki çelişkileri bulur: anlatılan nota ile çalınan nota, parmak yeri ile nota, Türkçe ile İngilizce.
# ders-denetle.py yapıyı ve sınırları denetler, bu betik metnin söylediğini hedefle karşılaştırır.
#   python3 enstruman/uretim-denetim/ders-celiski.py                    (uygulamadaki 36 ders ve bütün pilot dersler)
#   python3 enstruman/uretim-denetim/ders-celiski.py dosya.json [...]
#   python3 enstruman/uretim-denetim/ders-celiski.py --bozma            (metni bozup kaçının yakalandığını sayar)
# Hata varsa çıkış kodu 1. Tutuşun, soluğun ve ezginin doğruluğunu kod bilemez.
import copy, json, pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parent.parent
ENST = {e["id"]: e for e in json.loads((KOK / "web" / "enstrumanlar.json").read_text(encoding="utf-8"))["enstrumanlar"]}
# uretim/ altındaki dersler yeni çalgıları da kullanır.
EK = KOK / "uretim" / "enstrumanlar-ek.json"
if EK.exists():
    ENST.update({e["id"]: e for e in json.loads(EK.read_text(encoding="utf-8"))["enstrumanlar"]})
HARF = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
TR = {"Do": 0, "Re": 2, "Mi": 4, "Fa": 5, "Sol": 7, "La": 9, "Si": 11}
AD = r"(?:Do|Re|Mi|Fa|Sol|La|Si)(?:(?: bemol| ?♭)| diyez)?"
# Yazılan nota duyulandan kaç yarım ses yukarıda.
AKTARIM = {"klarnet": 2, "trompet": 2, "saksafon": 9, "blok-flut": -12, "okarina": -12}

# Parmak yerleri. Kaynaklar uretim/kaynaklar/<çalgı>.json içinde. Anahtar duyulan notadır, değer "yer" metninde o notanın yanında durur.
PARMAK = {
    "klarnet": {"F4": "açık", "Eb4": "sol başparmak", "D4": "sol başparmak ve işaret", "C4": "sol başparmak, işaret ve orta", "Bb3": "sol başparmak, işaret, orta ve yüzük"},
    "trompet": {"Bb3": "(açık)", "C4": "(1+3)", "D4": "(1+2)", "Eb4": "(1)", "F4": "(açık)"},
    "blok-flut": {"B5": "(1)", "A5": "(1, 2)", "G5": "(1, 2, 3)"},
    "mizika": {"C5": "4. delikte üfle", "D5": "4. delikte çek", "E5": "5. delikte üfle", "F5": "5. delikte çek", "G5": "6. delikte üfle", "A5": "6. delikte çek", "B5": "7. delikte çek", "C6": "7. delikte üfle"},
    "okarina": {"C5": "on ana deliği kapat", "D5": "sağ serçeyi kaldır", "E5": "sağ serçe ve yüzük parmağını kaldır", "F5": "sağ serçe, yüzük ve orta parmağını kaldır"},
    "kalimba": {"C4": "ortada", "D4": "ortanın hemen solunda", "E4": "ortanın hemen sağında", "F4": "ortadan sola ikinci dil", "G4": "ortadan sağa ikinci dil"},
    "akordeon": {"C4": "(başparmak)", "D4": "(işaret)", "E4": "(orta)", "F4": "(yüzük)", "G4": "(serçe)"},
}
KARSILASTIRMA = ("bemol", "çiftin", "teli", "tel ", "akor", "tutuş", "konum", "pozisyon", "yanında", "sonraki", "üstünde", "altında", "bırak", "majör", "minör", "akort", "daha ", "’den ", "’dan ", "'den ", "'dan ", "geç", "bir üst", "arası", "hemen ", "boşken")
KALIMBA_NO = {"C4": 1, "D4": 2, "E4": 3, "F4": 4, "G4": 5}
SAYI_TR = {"iki": 2, "üç": 3, "dört": 4, "beş": 5, "altı": 6, "yedi": 7, "sekiz": 8, "dokuz": 9}
AKOR_TUR = {"": (0, 4, 7), "m": (0, 3, 7), "7": (0, 4, 7, 10), "m7": (0, 3, 7, 10), "maj7": (0, 4, 7, 11), "sus2": (0, 2, 7), "sus4": (0, 5, 7), "5": (0, 7)}


def midi(n):
    m = re.fullmatch(r"([A-G])(#|b|♭)?(-?\d)", n)
    return 12 * (int(m.group(3)) + 1) + HARF[m.group(1)] + {"#": 1, None: 0}.get(m.group(2), -1)


def tr_sinif(ad):
    m = re.match(r"(Do|Re|Mi|Fa|Sol|La|Si)", ad)
    return (TR[m.group(1)] + (-1 if re.search(r"bemol|♭", ad) else 1 if "diyez" in ad else 0)) % 12


def tr_listeler(metin):
    """Metindeki "Do, Re, Mi" ya da "Do Re Mi" gibi nota sıraları (en az iki nota), perde sınıfı olarak."""
    ayir = r"(?:,? (?:ve |ardından |sonra )?|,)"
    return [[tr_sinif(x) for x in re.findall(AD, m.group())] for m in re.finditer(rf"\b{AD}\d?(?:{ayir}{AD}\d?(?![\wçğıöşü]))+", metin)]


def en_listeler(metin):
    nota = r"(?<![\w-])[A-G](?:-flat|-sharp|b|#|♭)?\d?(?![\w’'-])"
    sinif = lambda x: (HARF[x[0]] + (-1 if re.search(r"flat|b|♭", x[1:]) else 1 if re.search(r"sharp|#", x) else 0)) % 12
    return [[sinif(x) for x in re.findall(nota, m.group())] for m in re.finditer(rf"{nota}(?:(?:, (?:and |then )?| (?:and |then )?){nota})+", metin)]


def parcasi(kisa, uzun):
    return any(uzun[i : i + len(kisa)] == kisa for i in range(len(uzun) - len(kisa) + 1))


def yer_denetle(enst, yer, duyulan, hata):
    tablo = PARMAK.get(enst)
    if not tablo or not yer:
        return
    kaydir = AKTARIM.get(enst, 0) % 12
    for n in dict.fromkeys(duyulan):
        if n not in tablo:
            hata(f"{n} için parmak tablosunda kayıt yok")
            continue
        yazilan = (midi(n) + kaydir) % 12
        # Metinde o notanın adından sonra gelen açıklama, bir sonraki nota adına kadar.
        parcalar = [(tr_sinif(m.group(1)), m.group(2)) for m in re.finditer(rf"\b({AD})(?![\wçğıöşü])((?:(?!\b{AD}(?![\wçğıöşü])).)*)", yer)]
        benim = [p.strip(" .,·:/") for s, p in parcalar if s == yazilan]
        if not benim:
            hata(f"yer metninde {n} yok: {yer}")
            continue
        temiz = [re.sub(r"^(için|\d(?= )) ?", "", p).split(". İki ek")[0].strip(" .") for p in benim]
        temiz = [re.sub(r" ?\(sus\)$|[,;]? ?\d$", "", p).strip(" ,") for p in temiz]
        if not all(p == tablo[n].strip(" .") for p in temiz):
            hata(f"{n} için yer '{temiz[0]}', olması gereken '{tablo[n]}'")
    if enst == "kalimba":
        for no, ad in re.findall(rf"(\d) ({AD})", yer):
            if [k for k, v in KALIMBA_NO.items() if v == int(no)] and midi([k for k, v in KALIMBA_NO.items() if v == int(no)][0]) % 12 != tr_sinif(ad):
                hata(f"kalimba dili {no} ile {ad} tutmuyor")


def nota_yeri_denetle(enst, h, hata):
    """ "Do: 2. tel 1. perde" gibi tariflerde tel ve perde o notayı veriyor mu, hedefteki notalar arasında mı."""
    akort = (ENST[enst].get("akortlar") or [{}])[0].get("teller")
    if not akort:
        return
    duyulan = [midi(x) for x in h["notalar"].split() if x != "-"]
    for ad, tel, perde in re.findall(rf"\b({AD})[^:;.]{{0,12}}: ?(\d)\. tel(?:in|de)?,? ?(boş|\d+)", h.get("yer", "").replace("#", " diyez")):
        if int(tel) > len(akort):
            hata(f"{tel}. tel bu çalgıda yok")
            continue
        s = midi(akort[len(akort) - int(tel)]) + (0 if perde == "boş" else int(perde))
        if s % 12 != tr_sinif(ad) or s not in duyulan:
            hata(f"{ad} için {tel}. tel {perde} yanlış yer ya da hedefte yok")


def sap_denetle(enst, adim, hata):
    """Akor adımında söylenen tel ve perdeler gerçekten o akoru veriyor mu."""
    h, akort = adim["hedef"], (ENST[enst].get("akortlar") or [{}])[0].get("teller")
    akorlar = (h.get("akorlar") or "").split()
    if not akort or len(akorlar) != 1 or not h.get("yer"):
        return
    m = re.fullmatch(r"([A-G])(#|b)?(.*)", akorlar[0])
    kok = (HARF[m.group(1)] + {"#": 1, "b": -1, None: 0}[m.group(2)]) % 12
    beklenen = {(kok + a) % 12 for a in AKOR_TUR[m.group(3)]}
    teller = {len(akort) - i: midi(t) for i, t in enumerate(akort)}  # katalog kalından inceye, "1. tel" en ince
    ses = dict(teller)
    for tel, perde in re.findall(r"(\d)\. tel(?:in)? (\d+)\. perde", h["yer"]):
        ses[int(tel)] = teller[int(tel)] + int(perde)
    for grup in re.findall(r"((?:\d\.(?:,| ve)? ?)+) ?tel(?:ler)? çalınmaz", h["yer"]):
        for tel in re.findall(r"\d", grup):
            ses.pop(int(tel), None)
    siniflar = {s % 12 for s in ses.values()}
    if siniflar != beklenen:
        hata(f"{akorlar[0]} tarifi {sorted(siniflar)} veriyor, akor {sorted(beklenen)}")


def adim_denetle(enst, a, hata):
    h, en, metin = a.get("hedef") or {}, a.get("en") or {}, a.get("anlatim", "")
    # 1. Türkçe ile İngilizce aynı nota sıralarını ve aynı rakamları söyler.
    for k in ("anlatim", "kurtarma", "ipucu"):
        t, e = a.get(k, ""), en.get(k, "")
        if not t or not e:
            continue
        tl, el = [x for x in tr_listeler(t) if len(x) > 2], [x for x in en_listeler(e) if len(x) > 2]
        if len(tl) == len(el) and any(not parcasi(x, y) and not parcasi(y, x) for x, y in zip(tl, el)):
            hata(f"{k}: Türkçe ve İngilizce nota sırası ayrı: {tl} / {el}")
        temiz = lambda s: sorted(re.findall(r"\d+(?:\.\d+)?", re.sub(r"(\d),(\d)", r"\1.\2", re.sub(r"\b[A-G](?:b|#|♭|-flat|-sharp)? ?\d\b(?! and \d)|\b(?:Do|Re|Mi|Fa|Sol|La|Si)(?: bemol| ?♭)? ?\d(?!\d|\. (?:tel|perde|delik))", "", s))))
        if set(temiz(t)) != set(temiz(e)) and temiz(t) and temiz(e) and not re.search(r"\bfrom \d to \d", e):
            hata(f"{k}: Türkçe ve İngilizce sayılar ayrı: {temiz(t)} / {temiz(e)}")
    n = [x for x in h.get("notalar", "").split() if x != "-"]
    if n:
        duyulan = [midi(x) for x in n]
        d12 = [x % 12 for x in duyulan]
        kaydir = AKTARIM.get(enst, 0)
        y12 = [(x + kaydir) % 12 for x in duyulan]
        # 2. Aktarımlı çalgıda "yazılı" notalar hedefin yazılı karşılığı, "duyulan" notalar hedefin kendisidir.
        if enst in ("klarnet", "saksafon", "trompet"):
            yazili = [tr_sinif(x) for g in re.findall(rf"[Yy]azılı ((?:{AD}\d?(?:, | ve |, ardından | )?)+)", metin) for x in re.findall(AD, g)]
            if yazili and (set(yazili) - set(y12) or (len(yazili) >= len(y12) and yazili != y12)):
                hata(f"yazılı notalar {yazili}, hedefin yazılı karşılığı {y12}")
            for g in re.findall(rf"[Dd]uyulan (?:ses(?:ler)?|nota(?:lar)?) ((?:{AD} ?\d?(?:, | ve |, ardından | )?)+)", metin):
                dl = [tr_sinif(x) for x in re.findall(AD, g)]
                if not parcasi(dl, d12) and dl != list(dict.fromkeys(d12)):
                    hata(f"duyulan notalar {dl}, hedef {d12}")
                for ad, okt in re.findall(rf"({AD}) ?(\d)", g):
                    if not any(x % 12 == tr_sinif(ad) and x // 12 - 1 == int(okt) for x in duyulan):
                        hata(f"duyulan {ad}{okt} hedefte yok: {' '.join(n)}")
        # 3. Anlatımdaki nota sırası hedefte de aynı sırada geçer (yazılı ya da duyulan adla).
        else:
            for l in tr_listeler(metin):
                if len(l) > 2 and not parcasi(l, d12) and sorted(set(l)) != sorted(set(d12)) and "akor" not in metin and " say" not in metin:
                    hata(f"anlatımdaki sıra {l}, hedef {d12}")
        # 4. Oktav numarası: metinde geçen B4 gibi adlar ya duyulan ya yazılı notadır.
        for ad in re.findall(r"\b([A-G][b♭#]?\d)\b", metin):
            if midi(ad) not in duyulan and midi(ad) - kaydir not in duyulan and a["tur"] == "nota" and "akort" not in metin.lower():
                hata(f"metindeki {ad} hedefte yok: {' '.join(n)}")
        yer_denetle(enst, h.get("yer", ""), n, hata)
        nota_yeri_denetle(enst, h, hata)
        # 5. "İki vuruş" denen uzun ses hedefte de vardır.
        s = [float(x) for x in h.get("sureler", "").split()]
        for w in re.findall(r"\b(iki|üç|dört) vuruş (?:tut|çal|üfle|sürdür|uzat|sürsün|boyunca)", metin):
            if s and SAYI_TR[w] not in s and "sus" not in metin:
                hata(f"metin {w} vuruşluk ses istiyor, süreler {h['sureler']}")
        # Anlatımda adı geçen her nota hedefte vardır; "yanındaki", "bırak" gibi komşu notayı anan cümleler dışında.
        adlar = {tr_sinif(x) for x in re.findall(rf"(?<![\w’'])({AD})(?![\wçğıöşü]| (?:el|baş|işaret|orta|yüzük|serçe|avuç|avuc|kol|dirse|bile|ayak|ayağ))", metin)}
        fazla = adlar - set(d12) - set(y12 if enst in ("klarnet", "saksafon", "trompet") else ())
        if fazla and not any(k in metin.lower() for k in KARSILASTIRMA):
            hata(f"anlatımda {sorted(fazla)} geçiyor, hedef {sorted(set(d12))}")
    if a["tur"] == "akor":
        sap_denetle(enst, a, hata)
    # 6. Vurmalı: "üçte bekle" denen sayı desende boştur, "birde düm" denen sayıda D vardır.
    if a["tur"] == "vurmali" and h.get("desen"):
        d = h["desen"].split()
        # "Düm, tek, sus, ka" diye sayılan dizi desende aynı sırayla geçer.
        harfler = {"düm": "D", "tek": "T", "ka": "K", "sus": "-", "bekle": "-"}
        for k in (metin, a.get("ipucu", "")):
            for m in re.finditer(r"\b(?:düm|tek|ka|sus|bekle)(?:(?:, | ve |, sonra )(?:düm|tek|ka|sus|bekle)\b){2,}", k.lower().replace("i̇", "i")):
                l = [harfler[x] for x in re.findall(r"\b(düm|tek|ka|sus|bekle)\b", m.group())]
                if not parcasi(l, d):
                    hata(f"metin {' '.join(l)} diyor, desen {' '.join(d)}")
        # "Bir ve üçte ... vur", "iki ve dörtte ... bekle".
        sayi = {"bir": 0, "iki": 1, "üç": 2, "dört": 3}
        for m in re.finditer(r"\b(bir|iki|üç) ve (iki|üç|dört)t[ae]\b([^.]*)", metin.lower().replace("i̇", "i")):
            bos = bool(re.search(r"\bbekle|boş|dinle", m.group(3)))
            for i in (sayi[m.group(1)], sayi[m.group(2)]):
                if i < len(d) and (d[i] == "-") != bos:
                    hata(f"metin '{m.group().strip()}' diyor, desenin {i + 1}. sayısı {d[i]}")
        sira = {"birde": 0, "ikide": 1, "üçte": 2, "dörtte": 3}
        for w, i in sira.items():
            for m in re.finditer(rf"\b{w}\b[^.,]*?\b(bekle|sus|dinle|düm|tek|ka)\b", metin.lower()):
                harf = {"düm": "D", "tek": "T", "ka": "K"}.get(m.group(1), "-")
                ayri = re.search(r"\bbekle|sus|dinle|düm|tek|ka\b", metin.lower()[m.start() : m.end() - len(m.group(1))])
                if i < len(d) and not ayri and harf not in (d[i], d[i + 4] if len(d) > i + 4 else d[i]):
                    hata(f"metin {w} '{m.group(1)}' diyor, desende {d[i]}")
    # 7. Teldeki mesafe: üst eşikten tam ses = tel boyu × (1 − 2^(−2/12)).
    if enst in ("cello", "ud") and "yaklaşık" in metin and "cm" in metin:
        boy = {"cello": (69.5, 69.5), "ud": (58, 61)}[enst]
        alt, ust = (b * (1 - 2 ** (-2 / 12)) for b in boy)
        v = float(re.search(r"yaklaşık ([\d,]+) cm", metin).group(1).replace(",", "."))
        if not alt - 0.4 <= v <= ust + 0.4:
            hata(f"tam ses mesafesi {v} cm, hesap {alt:.1f}-{ust:.1f} cm")


def denetle(dersler):
    hatalar = []
    for d in dersler:
        for i, a in enumerate(d.get("adimlar") or [], 1):
            adim_denetle(d["enstruman"], a, lambda m: hatalar.append(f"{d['id']} adım {i}: {m}"))
    return hatalar


def oku(yol):
    v = json.loads(pathlib.Path(yol).read_text(encoding="utf-8"))
    return v["dersler"] if isinstance(v, dict) else v


def bozma(dersler):
    """Her nota adımında bir nota, bir parmak yeri ve bir metin adı değiştirilir."""
    sayac = {"hedef notası": [0, 0], "parmak yeri": [0, 0], "anlatımdaki nota": [0, 0], "akor tarifi": [0, 0], "vurmalı desen": [0, 0]}
    def dene(tur, d, i, degistir):
        k = {**d, "adimlar": [copy.deepcopy(d["adimlar"][i])]}
        if degistir(k["adimlar"][0]):
            sayac[tur][1] += 1
            sayac[tur][0] += bool(denetle([k]))
    for d in dersler:
        for i, a in enumerate(d["adimlar"]):
            h = a.get("hedef") or {}
            if h.get("notalar"):
                def nota(x):
                    l = x["hedef"]["notalar"].split(); j = len(l) - 1
                    l[j] = {"C": "D", "D": "E", "E": "F", "F": "G", "G": "A", "A": "B", "B": "C"}[l[j][0]] + l[j][1:]; x["hedef"]["notalar"] = " ".join(l); return True
                dene("hedef notası", d, i, nota)
                m = re.search(AD, a["anlatim"])
                if m:
                    def ad(x):
                        x["anlatim"] = x["anlatim"][: m.start()] + ("La" if not m.group().startswith("La") else "Fa") + x["anlatim"][m.end() :]; return True
                    dene("anlatımdaki nota", d, i, ad)
                if h.get("yer") and d["enstruman"] in PARMAK:
                    def yer(x):
                        y = x["hedef"]["yer"]; z = y
                        for p, q in (("(1, 2, 3)", "(1, 2)"), ("(1)", "(2)"), ("(1, 2)", "(1, 3)"), ("üfle", "çek"), ("1+3", "2+3"), ("1+2", "1+3"), ("açık", "1"), ("başparmak ve işaret", "başparmak"), ("serçeyi", "yüzüğü"), ("solunda", "sağında"), ("ortada", "solda"), ("(orta)", "(işaret)"), ("(başparmak)", "(işaret)"), ("sola", "sağa"), ("sağında", "solunda"), ("başparmak", "işaret")):
                            if p in y:
                                z = y.replace(p, q, 1); break
                        x["hedef"]["yer"] = z; return z != y
                    dene("parmak yeri", d, i, yer)
            if a["tur"] == "akor" and h.get("yer") and len(h.get("akorlar", "").split()) == 1 and re.search(r"\d+\. perde", h["yer"]):
                def perde(x):
                    x["hedef"]["yer"] = re.sub(r"(\d+)(\. perde)", lambda m: str(int(m.group(1)) + 1) + m.group(2), x["hedef"]["yer"], count=1); return True
                dene("akor tarifi", d, i, perde)
            if a["tur"] == "vurmali":
                def desen(x):
                    l = x["hedef"]["desen"].split(); l[2] = "-" if l[2] != "-" else "D"; x["hedef"]["desen"] = " ".join(l); return True
                dene("vurmalı desen", d, i, desen)
    return sayac


if __name__ == "__main__":
    arg = [x for x in sys.argv[1:] if x != "--bozma"]
    yollar = arg or [KOK / "web" / "dersler.json", *sorted((KOK / "uretim" / "dersler").glob("*.json"))]
    hepsi = [d for y in yollar for d in oku(y)]
    if "--bozma" in sys.argv:
        for tur, (y, t) in bozma(hepsi).items():
            print(f"{tur}: {t} bozmanın {y} tanesi yakalandı")
        sys.exit(0)
    h = denetle(hepsi)
    print(f"{len(hepsi)} ders, {sum(len(d['adimlar']) for d in hepsi)} adım, {len(h)} çelişki")
    print("\n".join(h))
    sys.exit(1 if h else 0)
