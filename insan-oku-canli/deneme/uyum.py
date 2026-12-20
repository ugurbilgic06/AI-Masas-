"""Eski ve yeni index.html arasında JS'in dayandığı yapıyı karşılaştırır.
kullanım: python3 uyum.py eski.html yeni.html"""
import sys, re
from html.parser import HTMLParser
from collections import Counter

BOS = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr", "path", "rect", "circle", "line", "polyline", "polygon"}


class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ogeler = []  # (tag, attrs, yol)
        self.yigin = []
        self.metin = []
        self.style_etiket = 0
        self.scriptler = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.ogeler.append((tag, a, tuple(self.yigin)))
        if tag == "style":
            self.style_etiket += 1
        if tag == "script":
            self.scriptler.append(a.get("src"))
        if tag not in BOS:
            self.yigin.append((tag, a.get("id"), a.get("class")))

    def handle_startendtag(self, tag, attrs):
        self.ogeler.append((tag, dict(attrs), tuple(self.yigin)))

    def handle_endtag(self, tag):
        for i in range(len(self.yigin) - 1, -1, -1):
            if self.yigin[i][0] == tag:
                del self.yigin[i:]
                break

    def handle_data(self, d):
        if d.strip() and self.yigin and self.yigin[-1][0] not in ("script", "style", "title"):
            self.metin.append((self.yigin[-1], d.strip()))


def oku(yol):
    p = P()
    p.feed(open(yol, encoding="utf-8").read())
    return p


def bolum(yol):
    for t, i, c in yol:
        if t in ("section", "dialog") and i:
            return i
    return "-"


eski, yeni = oku(sys.argv[1]), oku(sys.argv[2])
sorun = []
eid = {a["id"]: (t, a, y) for t, a, y in eski.ogeler if "id" in a}
yid = {a["id"]: (t, a, y) for t, a, y in yeni.ogeler if "id" in a}
for i, (t, a, y) in eid.items():
    if i not in yid:
        sorun.append(f"kayıp id: {i}")
        continue
    t2, a2, y2 = yid[i]
    if t != t2:
        sorun.append(f"{i}: etiket {t} -> {t2}")
    for k, v in a.items():
        if k == "class":
            eksik = set(v.split()) - set((a2.get("class") or "").split())
            if eksik:
                sorun.append(f"{i}: sınıf kayıp {eksik}")
        elif k.startswith("data-") or k in ("hidden", "type", "disabled", "aria-pressed", "role", "for", "name", "maxlength", "value", "method", "novalidate", "autocomplete", "inputmode", "href", "target", "rel", "playsinline", "muted", "autoplay"):
            if a2.get(k, "__yok__") != v:
                sorun.append(f"{i}: {k} {v!r} -> {a2.get(k, 'YOK')!r}")
    if bolum(y) != bolum(y2):
        sorun.append(f"{i}: bölüm değişti {bolum(y)} -> {bolum(y2)}")

# data-* öznitelikli (kimliksiz) ögeler: bölüm başına sayılar korunmalı
def say(p):
    c = Counter()
    for t, a, y in p.ogeler:
        for k, v in a.items():
            if k.startswith("data-") and "id" not in a:
                c[(bolum(y), t, k, v)] += 1
    return c

ce, cy = say(eski), say(yeni)
for k, n in ce.items():
    if cy.get(k, 0) != n:
        sorun.append(f"data özniteliği sayısı {k}: {n} -> {cy.get(k, 0)}")
for k, n in cy.items():
    if k not in ce:
        sorun.append(f"yeni data özniteliği {k} x{n}")

# alt çubuk düğme sırası
def altlar(p):
    s = {}
    for t, a, y in p.ogeler:
        if t in ("button", "a") and any(x[0] == "footer" for x in y):
            s.setdefault(bolum(y), []).append((t, a.get("id"), a.get("data-m"), "hidden" in a))
    return s

ae, ay = altlar(eski), altlar(yeni)
for b, l in ae.items():
    if ay.get(b) != l:
        sorun.append(f"alt çubuk sırası {b}: {l} -> {ay.get(b)}")

# gizli (hidden) olan kimliksiz ögeler
he = Counter((bolum(y), t, a.get("data-m")) for t, a, y in eski.ogeler if "hidden" in a and "id" not in a)
hy = Counter((bolum(y), t, a.get("data-m")) for t, a, y in yeni.ogeler if "hidden" in a and "id" not in a)
if he != hy:
    sorun.append(f"hidden ögeler değişti: {he - hy} / yeni: {hy - he}")

# CSP ve metin kuralları
ham = open(sys.argv[2], encoding="utf-8").read()
if re.search(r"\sstyle\s*=", ham):
    sorun.append("satır içi style özniteliği var")
if yeni.style_etiket:
    sorun.append("<style> etiketi var")
if yeni.scriptler != ["uygulama.js"]:
    sorun.append(f"script listesi: {yeni.scriptler}")
dis = [u for u in re.findall(r"(?:href|src)\s*=\s*\"([^\"]+)\"", ham) if re.match(r"(https?:)?//", u)]
if dis:
    sorun.append(f"dış adres: {dis}")
eski_metin = Counter(d for _, d in eski.metin)
yeni_metin = Counter(d for _, d in yeni.metin)
if yeni_metin - eski_metin:
    sorun.append(f"yeni görünür metin: {list((yeni_metin - eski_metin).elements())}")
aria_gizli_degil = [a for t, a, y in yeni.ogeler if t in ("span", "i", "div") and not a and False]

print("SORUN YOK" if not sorun else "\n".join(sorun))
