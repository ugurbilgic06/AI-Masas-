# Kaynak sayfasını açar, düz metnini verir; kaynak dosyalarındaki alıntıların sayfada gerçekten durduğunu denetler.
#   python3 -I getir.py URL                  metnin başı (8000 karakter); --bas N ile N. karakterden sürer
#   python3 -I getir.py URL --ara "a|b"      düzenli ifadeye uyan yerler, çevresiyle
#   python3 -I getir.py --dogrula id [...]   kaynaklar/<id>.json içindeki bağlantıları açar, alinti alanlarını arar
# Sayfalar /tmp/kaynak-onbellek içinde saklanır. Aynı siteye saniyede en çok bir istek gider. Engelleyen site zorlanmaz.
import concurrent.futures, fcntl, hashlib, html, json, pathlib, re, subprocess, sys, time, unicodedata
from urllib.parse import quote, urlsplit

ONB = pathlib.Path("/tmp/kaynak-onbellek")
ONB.mkdir(exist_ok=True)
BURASI = pathlib.Path(__file__).resolve().parent


def sayfa(url):
    """(durum, metin); durum 'tamam' değilse kaynak sayılmaz."""
    url = quote(url.split("#")[0], safe=":/?&=%+,;@()!~*'$[]")
    ad = ONB / hashlib.sha1(url.encode()).hexdigest()
    t = ad.with_suffix(".json")
    if t.exists():
        return tuple(json.loads(t.read_text(encoding="utf-8")))
    with open(ONB / ("kilit-" + re.sub(r"\W", "_", urlsplit(url).netloc)), "w") as k:
        fcntl.flock(k, fcntl.LOCK_EX)
        r = subprocess.run(["curl", "-sL", "--proto", "=https,http", "--max-filesize", "40000000", "-m", "40", "-A", "Mozilla/5.0 (compatible; source-check)",
                            "-o", str(ad), "-w", "%{http_code} %{content_type}", "--", url], capture_output=True, text=True)
        if r.stdout.startswith(("429", "503")):  # yoğunluk: bir kez bekle, yeniden dene
            time.sleep(20)
            r = subprocess.run(r.args, capture_output=True, text=True)
        time.sleep(1)
    kod, _, tur = r.stdout.partition(" ")
    if r.returncode or kod != "200" or not ad.exists():
        ad.unlink(missing_ok=True)
        s = (f"açılamadı (HTTP {kod}, curl {r.returncode})", "")
        if kod in ("404", "410", "403", "401"):
            t.write_text(json.dumps(s), encoding="utf-8")
        return s
    ham = ad.read_bytes()
    ad.unlink()
    if ham[:5] == b"%PDF-":
        p = ad.with_suffix(".pdf")
        p.write_bytes(ham)
        m = subprocess.run(["pdftotext", "-q", str(p), "-"], capture_output=True).stdout.decode("utf-8", "replace")
        p.unlink()
    elif "html" in tur or b"<html" in ham[:3000].lower():
        from bs4 import BeautifulSoup
        b = BeautifulSoup(ham, "html.parser")
        for x in b(["script", "style", "noscript", "svg"]):
            x.decompose()
        m = b.get_text(" ")
    elif tur.startswith("text/") or "json" in tur:
        m = html.unescape(ham.decode("utf-8", "replace"))
    else:
        return (f"okunamayan tür {tur}", "")
    m = re.sub(r"\s+", " ", m).strip()
    if len(m) < 4000 and re.search(r"anubis|just a moment|captcha|verify(ing)? (that )?you are|not a (ro)?bot|enable javascript and cookies", m, re.I):
        s = ("robot engeli sayfası, kaynak sayılmaz", "")
        t.write_text(json.dumps(s, ensure_ascii=False), encoding="utf-8")
        return s
    s = ("tamam", m) if len(m) > 200 else ("sayfa boş (betik ya da engel sayfası olabilir)", m)
    t.write_text(json.dumps(s, ensure_ascii=False), encoding="utf-8")
    return s


def yalin(t):
    t = unicodedata.normalize("NFKD", re.sub(r"\[\d+\]", "", t)).lower()
    return "".join(c for c in t if c.isalnum())


def dogrula(i):
    k = json.loads((BURASI / "kaynaklar" / f"{i}.json").read_text(encoding="utf-8"))
    c = []
    for t in k["teknik"]:
        durum, m = sayfa(t["url"])
        if durum != "tamam":
            c.append((i, "AÇILAMADI", t["url"], durum))
            continue
        y = yalin(m)
        p = [yalin(x) for x in re.split(r"\.\.\.|…|\[.*?\]", t.get("alinti") or "") if yalin(x)]
        c.append((i, "bulundu" if p and all(x in y for x in p) else "ALINTI YOK", t["url"], t.get("alinti")))
    return c


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[0] == "--dogrula":
        say = {}
        with concurrent.futures.ThreadPoolExecutor(12) as h:
            for liste in h.map(dogrula, a[1:]):
                for s in liste:
                    say[s[1]] = say.get(s[1], 0) + 1
                    if s[1] != "bulundu":
                        print(" | ".join(map(str, s)))
        print(say)
        sys.exit()
    durum, m = sayfa(a[0])
    print(f"[{durum}, {len(m)} karakter]")
    if "--ara" in a:
        son = -1
        for n, x in enumerate(re.finditer(a[a.index("--ara") + 1], m, re.I)):
            if x.start() < son:
                continue
            if n > 60:
                break
            son = x.end() + 350
            print("...", m[max(0, x.start() - 250):son], "\n")
    else:
        b = int(a[a.index("--bas") + 1]) if "--bas" in a else 0
        print(m[b:b + 8000])
        if len(m) > b + 8000:
            print(f"[DEVAMI VAR: --bas {b + 8000} ya da --ara]")
