#!/usr/bin/env python3
"""Sayfalarda kullanılan kaynakları açar, kanit/ alıntılarını kaynak metninde arar, kaynak-durumu.json'ı yazar.

Kullanım: python3 kaynak-denetle.py [klasör]   (klasör: indirilenlerin durduğu yer, depo dışında; varsayılan /tmp/calgi-kaynak)
Tek süreç; aynı siteye en çok 2,2 saniyede bir istek; her sayfa bir kez iner; robots.txt'ye uyar; ret alınca yeniden denemez.
Yenilemek için yeni bir klasör ver. pdftotext (poppler) ister.
"""
import collections, datetime, glob, hashlib, html, json, os, re, subprocess, sys, threading, time, urllib.parse, urllib.robotparser

BURASI = os.path.dirname(os.path.abspath(__file__))
KLASOR = sys.argv[1] if len(sys.argv) > 1 else "/tmp/calgi-kaynak"
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36"
for k in ("ham", "metin"):
    os.makedirs(f"{KLASOR}/{k}", exist_ok=True)
IDX = f"{KLASOR}/idx.json"
idx = json.load(open(IDX)) if os.path.exists(IDX) else {}
kilit = threading.Lock()


def curl(u, yol, sure=25):
    p = subprocess.run(["curl", "-sSL", "--compressed", "--max-redirs", "5", "-m", str(sure), "-A", UA, "-H", "Accept-Language: tr,en;q=0.8", "-o", yol, "-w", "%{http_code}", u], capture_output=True, text=True)
    return int(p.stdout or 0)


def metin(yol):
    b = open(yol, "rb").read()
    if b[:4] == b"%PDF":
        return subprocess.run(["pdftotext", "-layout", yol, "-"], capture_output=True, text=True).stdout
    s = b.decode("utf-8", "replace")
    m = re.search(r"<title[^>]*>(.*?)</title>", s, re.S | re.I)
    baslik = html.unescape(m[1].strip()) if m else ""
    s = re.sub(r"(?is)<(script|style|noscript|svg|nav|footer|header|form)\b.*?</\1>", " ", s)
    s = re.sub(r"(?i)</?(p|div|li|h\d|br|tr|section|article)[^>]*>", "\n", s)
    s = html.unescape(re.sub(r"<[^>]+>", " ", s))
    return "BASLIK: " + baslik + "\n" + s


def site(alan, adresler):
    robots = urllib.robotparser.RobotFileParser()
    yol = f"{KLASOR}/ham/robots-{alan}"
    robots.parse(open(yol, errors="replace").read().splitlines() if curl(f"https://{alan}/robots.txt", yol, 12) == 200 else [])
    for u in adresler:
        time.sleep(2.2)
        ad = hashlib.sha1(u.encode()).hexdigest()[:12]
        if not robots.can_fetch(UA, u):
            r = {"durum": "robots"}
        else:
            r = {"durum": curl(u, f"{KLASOR}/ham/{ad}")}
            if r["durum"] == 200:
                open(f"{KLASOR}/metin/{ad}.txt", "w").write(metin(f"{KLASOR}/ham/{ad}"))
                r["dosya"] = ad + ".txt"
        r["tarih"] = datetime.datetime.now(datetime.timezone.utc).date().isoformat()
        with kilit:
            idx[u] = r
            json.dump(idx, open(IDX, "w"), indent=0)


icerik = {os.path.basename(f)[:-5]: json.load(open(f)) for f in sorted(glob.glob(f"{BURASI}/icerik/*.json"))}
adresler = list(dict.fromkeys([k["url"] for c in icerik.values() for k in c["kaynaklar"]] + ["https://apps.apple.com/app/id6850371817", "https://play.google.com/store/apps/details?id=com.vardan.enstruman"]))
siteler = collections.defaultdict(list)
for u in adresler:
    if u not in idx:
        siteler[urllib.parse.urlparse(u).netloc].append(u)
isler = [threading.Thread(target=site, args=x) for x in siteler.items()]
[t.start() for t in isler]
[t.join() for t in isler]

tekle = lambda s: re.sub(r"\s+", " ", s).strip()
hata = alinti = 0
for id_, c in icerik.items():
    govde = {}
    for k in c["kaynaklar"]:
        r = idx[k["url"]]
        if r["durum"] != 200:
            hata += 1
            print("HATA", id_, "açılmadı", r["durum"], k["url"])
        else:
            govde[k["no"]] = tekle(open(f"{KLASOR}/metin/{r['dosya']}").read())
    for z in json.load(open(f"{BURASI}/kanit/{id_}.json")):
        alinti += 1
        if tekle(z["alinti"]) not in govde.get(z["k"], ""):
            hata += 1
            print("HATA", id_, z["alan"], "alıntı kaynakta yok:", z["alinti"][:80])
if not hata:
    json.dump({"kaynaklar": {u: {"durum": idx[u]["durum"], "tarih": idx[u]["tarih"]} for u in sorted(adresler)}}, open(f"{BURASI}/kaynak-durumu.json", "w"), ensure_ascii=False, indent=1)
print(f"{len(adresler)} bağlantı, {alinti} alıntı, {hata} hata")
sys.exit(1 if hata else 0)
