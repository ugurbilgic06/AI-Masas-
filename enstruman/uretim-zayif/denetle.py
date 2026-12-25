# uretim-zayif toplu denetimi: ders yapısı, karar kaydı, adım türü oranı, kaynaksız nota, kopya ders, liste.csv.
#   python3 enstruman/uretim-zayif/denetle.py [id ...]      yalnız verilen çalgılar (id yoksa var olan hepsi)
#   python3 enstruman/uretim-zayif/denetle.py --tam         listedeki her çalgı bitmiş olmalı
#   python3 enstruman/uretim-zayif/denetle.py --liste       liste.csv'yi kaynak dosyalarından yeniden yazar
# İddiaların kaynakta gerçekten yazdığını kod bilemez; onu şüpheci denetim yapar.
import csv, importlib.util, json, pathlib, re, sys

BURASI = pathlib.Path(__file__).resolve().parent
_s = importlib.util.spec_from_file_location("ders_denetle", BURASI / "ders-denetle.py")
dd = importlib.util.module_from_spec(_s)
_s.loader.exec_module(dd)
ADAY = json.loads((BURASI.parent / "uretim" / "katalog-aday.json").read_text(encoding="utf-8"))["calgilar"]
LISTE = [c for c in ADAY if c["teknik"] in ("zayif", "yok") and not (BURASI.parent / "uretim" / "dersler" / f"{c['id']}.json").exists()]
KIM = {c["id"]: c for c in LISTE}
UFLEMELI = {"kamisli", "tahta", "bakir"}
GUVENLIK = re.compile(r"baş(ın|ınız)? dön|dinlen|ara ver|mola|zorlama|bırak ve", re.I)
KISISEL = re.compile(r"[\w.+-]+@[\w-]+\.\w+")
NOTA_ADI = re.compile(r"\b[A-G][#b♯♭]?\d\b")


def oku(yol):
    return json.loads(yol.read_text(encoding="utf-8"))


def metin(d):
    return " ".join(str(a.get("anlatim", "")) for a in d.get("adimlar", []))


def parcalar(t, n=5):
    k = re.findall(r"\w+", t.lower())
    return {tuple(k[i:i + n]) for i in range(len(k) - n + 1)}


def calgi_denetle(i):
    h = []
    ky, dy = BURASI / "kaynaklar" / f"{i}.json", BURASI / "dersler" / f"{i}.json"
    if i not in KIM:
        return [f"{i}: listede yok"], None, []
    if not ky.exists() or not dy.exists():
        return [f"{i}: kaynak ya da ders dosyası yok"], None, []
    try:
        k, v = oku(ky), oku(dy)
    except ValueError as e:
        return [f"{i}: JSON bozuk: {e}"], None, []
    ds = v.get("dersler", []) if isinstance(v, dict) else []
    h += dd.denetle(ds)
    for alan in ("ses_araligi", "teknik", "ezgiler", "emin_olunmayan", "karar", "acilamayan"):
        if alan not in k:
            h.append(f"{i}: kaynak dosyasında {alan} yok")
    if h and "karar" not in k:
        return h, k, ds
    urller = {t.get("url") for t in k["teknik"]}
    for t in k["teknik"]:
        if not re.match(r"https?://", t.get("url") or "") or not t.get("neyi") or not t.get("alinti"):
            h.append(f"{i}: teknik kaydında url, neyi ya da alinti boş")
    sa = k["ses_araligi"]
    if sa.get("id") != i:
        h.append(f"{i}: ses_araligi.id yanlış")
    if (sa.get("alt") or sa.get("ust")) and not sa.get("kaynak"):
        h.append(f"{i}: ses aralığının kaynağı yok")
    kr = k["karar"]
    sonuc = kr.get("sonuc")
    if sonuc not in ("YETERLİ", "YETERSİZ"):
        h.append(f"{i}: karar geçersiz")
    if not kr.get("gerekce"):
        h.append(f"{i}: gerekçe yok")
    kullanilan = set(kr.get("tutus_ses", [])) | set(kr.get("olcu", [])) | set(sa.get("kaynak") or [])
    for u in kullanilan - urller:
        h.append(f"{i}: karar ya da ses aralığı kaynağı teknik listesinde yok: {u}")
    if urller & set(k["acilamayan"]):
        h.append(f"{i}: açılamayan bağlantı kaynak sayılmış")
    if sonuc == "YETERLİ":
        alanlar = {re.sub(r"^(www|[a-z]{2,3}|m)\.", "", re.sub(r"https?://([^/]+).*", r"\1", u.lower())) for u in kr.get("tutus_ses", [])}
        if len(alanlar) < 2:
            h.append(f"{i}: tutuş ve ses üretimi iki ayrı siteye dayanmıyor")
        if not kr.get("olcu"):
            h.append(f"{i}: akort, ses aralığı ya da ritim kaynağı yok")
    if sonuc == "YETERSİZ" and len(ds) != 1:
        h.append(f"{i}: YETERSİZ ama {len(ds)} ders")
    if not 1 <= len(ds) <= 6 or [d.get("sira") for d in ds] != list(range(1, len(ds) + 1)):
        h.append(f"{i}: ders sayısı ya da sırası yanlış ({len(ds)})")
    adim = [a for d in ds for a in d.get("adimlar", [])]
    tum = json.dumps(ds, ensure_ascii=False)
    if len(ds) > 1:
        gevsek = sum(a.get("tur") in ("durus", "serbest") for a in adim)
        if gevsek * 3 > len(adim):
            h.append(f"{i}: duruş ve serbest {gevsek}/{len(adim)}, üçte biri geçiyor")
        if len(k["ezgiler"]) == 0:
            h.append(f"{i}: ezgiler boş")
        if KIM[i]["aile"] in UFLEMELI and not GUVENLIK.search(tum):
            h.append(f"{i}: üflemeli çalgıda güvenlik cümlesi yok")
    else:
        for a in adim:
            if a.get("tur") in ("nota", "bul", "akor", "akort"):
                h.append(f"{i}: tanışma dersinde {a['tur']} adımı")
    notali = any(a.get("tur") in ("nota", "bul") for a in adim)
    if notali and not (sa.get("alt") and sa.get("ust") and sa.get("kaynak")):
        h.append(f"{i}: kaynaksız nota (ses aralığı kaynağı yok)")
    if notali and not k.get("nota_kaynagi"):
        h.append(f"{i}: nota_kaynagi yok")
    for u in {x.get("url") for x in k.get("nota_kaynagi", [])} - urller:
        h.append(f"{i}: nota kaynağı teknik listesinde yok: {u}")
    if not notali and NOTA_ADI.search(tum) and not k.get("nota_kaynagi"):
        h.append(f"{i}: metinde kaynaksız nota adı: {NOTA_ADI.search(tum).group()}")
    if KISISEL.search(tum + json.dumps(k, ensure_ascii=False)):
        h.append(f"{i}: e-posta adresi var")
    if "—" in tum:
        h.append(f"{i}: uzun tire var")
    govdeler = [(a.get("anlatim"), json.dumps(a.get("hedef", {}), sort_keys=True)) for a in adim]
    if len(set(govdeler)) != len(govdeler):
        h.append(f"{i}: aynı adım iki kez")
    return h, k, ds


def kopyalar(dersler):
    p = [(d["id"], d["enstruman"], parcalar(metin(d))) for d in dersler]
    ters, h = {}, []
    for n, (_, _, s) in enumerate(p):
        ortak = {}
        for x in s:
            for m in ters.setdefault(x, []):
                ortak[m] = ortak.get(m, 0) + 1
            ters[x].append(n)
        for m, o in ortak.items():
            oran = o / max(1, min(len(s), len(p[m][2])))
            if oran > 0.4:
                h.append(f"{p[n][0]} ile {p[m][0]}: metnin yüzde {round(oran * 100)}'i aynı")
    return h


def liste_yaz():
    with open(BURASI / "liste.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "ad", "aile", "bolge", "karar", "ders_sayisi", "acilan_kaynak", "acilamayan_kaynak", "gerekce"])
        for c in LISTE:
            ky, dy = BURASI / "kaynaklar" / f"{c['id']}.json", BURASI / "dersler" / f"{c['id']}.json"
            if ky.exists() and dy.exists():
                k = oku(ky)
                w.writerow([c["id"], c["ad"], c["aile"], c["bolge"], k["karar"]["sonuc"], len(oku(dy)["dersler"]), len(k["teknik"]), len(k["acilamayan"]), k["karar"]["gerekce"]])


if __name__ == "__main__":
    arg = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--tam" in sys.argv:
        arg = list(KIM)
    ids = arg or sorted({p.stem for d in ("dersler", "kaynaklar") for p in (BURASI / d).glob("*.json")})
    hatalar, tum, say = [], [], {}
    for i in ids:
        h, k, ds = calgi_denetle(i)
        hatalar += h
        tum += [d for d in ds if d.get("id") and d.get("enstruman")]
        if k and "karar" in k:
            a = (k["karar"].get("sonuc"), len(ds))
            say[a] = say.get(a, 0) + 1
    if arg and "--tam" not in sys.argv:  # verilenleri var olanların hepsiyle de karşılaştır
        for p in (BURASI / "dersler").glob("*.json"):
            if p.stem not in arg:
                try:
                    tum += oku(p)["dersler"]
                except (ValueError, KeyError):
                    pass
        hatalar += [x for x in kopyalar(tum) if any(re.search(rf"(^|ile ){re.escape(i)}-\d+( |:)", x) for i in arg)]
    else:
        hatalar += kopyalar(tum)
    if "--liste" in sys.argv:
        liste_yaz()
    turler = {}
    for d in tum:
        for a in d["adimlar"]:
            turler[a.get("tur")] = turler.get(a.get("tur"), 0) + 1
    print(f"{len(ids)} çalgı, listede {len(LISTE)}; karar ve ders sayısı: {say}")
    print(f"adım türleri: {turler}")
    print(f"{len(hatalar)} hata")
    print("\n".join(hatalar))
    sys.exit(1 if hatalar else 0)
