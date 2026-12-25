"""Masa nesnelerinin boyaları: porselen desenleri, telve, oyma yazılar. Hepsi burada kodla çizilir (PIL + numpy)."""
import math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as nd

KAYNAK, CIKTI = Path(sys.argv[1]), Path(sys.argv[2])
CIKTI.mkdir(parents=True, exist_ok=True)
MAVI, KIRMIZI, YAPRAK, ALTIN, AK = (24, 62, 122), (172, 34, 36), (38, 104, 92), (176, 128, 52), (250, 248, 242)


def gurultu(boy, olcek, tohum, kat=5):
    r = np.random.default_rng(tohum)
    t = np.zeros(boy)
    g = 1.0
    for i in range(kat):
        n = r.standard_normal(boy)
        t += g * nd.gaussian_filter(n, olcek / 2**i, mode="wrap") * (olcek / 2**i)
        g *= 0.55
    return (t - t.min()) / (t.max() - t.min())


class Tabak:
    """Üstten izdüşüm: merkez (0,0), kenar yarıçapı 1. Dört kat büyük çizilir, küçültülür."""

    def __init__(s, n=1536, zemin=AK):
        s.n, s.b = n, n * 2
        s.im = Image.new("RGB", (s.b, s.b), zemin)
        s.d = ImageDraw.Draw(s.im)

    def p(s, r, a):
        return (s.b / 2 + r * s.b / 2 * math.cos(a), s.b / 2 + r * s.b / 2 * math.sin(a))

    def halka(s, r, en, renk):
        u = r * s.b / 2
        s.d.ellipse([s.b / 2 - u, s.b / 2 - u, s.b / 2 + u, s.b / 2 + u], outline=renk, width=max(1, int(en * s.b / 2)))

    def sekil(s, noktalar, renk):
        s.d.polygon([s.p(r, a) for r, a in noktalar], fill=renk)

    def damla(s, r0, r1, a, en, renk):
        k = 24
        yol = [(r0 + (r1 - r0) * i / k, a + en * math.sin(math.pi * (i / k) ** 0.75)) for i in range(k + 1)]
        yol += [(r0 + (r1 - r0) * i / k, a - en * math.sin(math.pi * (i / k) ** 0.75)) for i in range(k, -1, -1)]
        s.sekil(yol, renk)

    def nokta(s, r, a, u, renk):
        x, y = s.p(r, a)
        u *= s.b / 2
        s.d.ellipse([x - u, y - u, x + u, y + u], fill=renk)

    def bitir(s, ad, titre=1.4):
        im = s.im.resize((s.n, s.n), Image.LANCZOS)
        # El boyaması: çizgi kıyıları hafif oynar, sır rengi eşit değildir.
        a = np.asarray(im).astype(float)
        dy = (gurultu((s.n, s.n), 14, 3) - 0.5) * titre * 4
        dx = (gurultu((s.n, s.n), 14, 4) - 0.5) * titre * 4
        y, x = np.mgrid[0 : s.n, 0 : s.n]
        a = np.stack([nd.map_coordinates(a[..., c], [y + dy, x + dx], order=1, mode="nearest") for c in range(3)], -1)
        ton = 0.93 + 0.12 * gurultu((s.n, s.n), 60, 8)[..., None]
        koyu = (a.mean(-1, keepdims=True) < 190).astype(float)
        a = a * (1 - koyu) + np.clip(a * (0.82 + 0.42 * gurultu((s.n, s.n), 18, 9)[..., None]), 0, 255) * koyu
        Image.fromarray(np.clip(a * ton, 0, 255).astype("uint8")).save(CIKTI / f"{ad}.png")


# Fincan tabağı: lale ve yaprak kuşağı (mavi), kırmızı çizgi, altın kenar.
t = Tabak()
t.halka(0.995, 0.03, ALTIN)
t.halka(0.945, 0.008, MAVI)
for i in range(16):
    a = i * math.tau / 16
    t.damla(0.68, 0.915, a, 0.062, MAVI)
    t.damla(0.72, 0.87, a, 0.028, AK)
    t.damla(0.74, 0.84, a, 0.014, KIRMIZI)
    b = a + math.tau / 32
    t.damla(0.76, 0.93, b, 0.026, YAPRAK)
    t.nokta(0.715, b, 0.013, KIRMIZI)
    t.nokta(0.68, b, 0.007, MAVI)
t.halka(0.655, 0.006, MAVI)
t.halka(0.635, 0.012, KIRMIZI)
t.bitir("tabak")

# İkinci tabak (uyumda karşıdaki kişi): narçiçeği kuşağı.
t = Tabak()
t.halka(0.995, 0.03, ALTIN)
t.halka(0.945, 0.008, KIRMIZI)
for i in range(24):
    a = i * math.tau / 24
    t.damla(0.74, 0.92, a, 0.05, KIRMIZI)
    t.damla(0.79, 0.89, a, 0.02, AK)
    t.nokta(0.70, a + math.tau / 48, 0.012, MAVI)
t.halka(0.655, 0.006, KIRMIZI)
t.halka(0.635, 0.012, MAVI)
t.bitir("tabak2")

# Fincanın dışı: açılmış silindir (yatay açı, dikey boy). Yanda büyük motif, ağızda altın.
im = Image.new("RGB", (3072, 1024), AK)
d = ImageDraw.Draw(im)
d.rectangle([0, 0, 3072, 46], fill=ALTIN)
d.rectangle([0, 84, 3072, 96], fill=MAVI)
for i in range(12):
    x = 128 + i * 256
    for en, boy, renk in ((92, 300, MAVI), (52, 210, AK), (28, 150, KIRMIZI)):
        yol = [(x + en * math.sin(math.pi * k / 30) ** 1.4 * (1 if k <= 30 else -1), 400 - boy + 2 * boy * (k / 30)) for k in range(31)]
        yol += [(2 * x - px, py) for px, py in reversed(yol)]
        d.polygon(yol, fill=renk)
    d.ellipse([x + 116, 200, x + 140, 224], fill=KIRMIZI)
    d.ellipse([x + 112, 560, x + 144, 592], fill=YAPRAK)
    for s_ in (-1, 1):
        d.polygon([(x + 128, 540), (x + 128 + s_ * 40, 440), (x + 128, 300), (x + 128 + s_ * 12, 430)], fill=YAPRAK)
d.rectangle([0, 770, 3072, 784], fill=MAVI)
d.rectangle([0, 806, 3072, 830], fill=KIRMIZI)
im.filter(ImageFilter.GaussianBlur(1.2)).save(CIKTI / "fincan-dis.png")

# Telve: fincanın içinin açılmış hâli (yatay açı, dikey: 0 ağız, 1 dibin ortası). Akan damarlar, temiz kalmış yerler.
H, W = 1024, 2048
y, x = np.mgrid[0:H, 0:W]
v = y / H
akis = nd.gaussian_filter(np.random.default_rng(5).standard_normal((H, W)), (70, 9), mode="wrap")
akis = (akis - akis.min()) / (akis.max() - akis.min())
iri = gurultu((H, W), 90, 21)
ince = gurultu((H, W), 16, 22, 4)
tane = np.random.default_rng(23).random((H, W))
kiyi = 0.30 + 0.5 * (iri - 0.5) + 0.55 * (akis - 0.5) + 0.12 * (ince - 0.5)
yogun = np.clip((v - kiyi) * 5.5, 0, 1)
# Temiz halka ve patika: anlatılan şekiller burada okunur.
for cx, cy, r, w in ((900, 660, 90, 26), (1500, 560, 60, 20)):
    m = np.hypot(x - cx, (y - cy) * 0.9)
    yogun *= 1 - 0.9 * np.exp(-(((m - r * 0) / r) ** 4))
    yogun = np.maximum(yogun, 0.95 * np.exp(-(((m - r * 0.45) / w) ** 2)))
yol = np.abs(x - (420 + 90 * np.sin(y / 90) + 26 * np.sin(y / 31)))
yogun *= 1 - 0.85 * np.exp(-((yol / (16 + 12 * iri)) ** 2)) * (v > 0.3)
yogun = np.clip(yogun + (tane > 0.9965 - 0.010 * v) * 0.8 * (v > 0.12), 0, 1)
yogun = nd.gaussian_filter(yogun, 1.1)
sir = np.array([238, 230, 214.0])
koyu = np.array([33, 17, 9.0])
kahve = np.array([112, 66, 34.0])
o = np.clip(yogun, 0, 1)[..., None]
renk = np.where(o < 0.5, sir + (kahve - sir) * np.clip(o / 0.5, 0, 1) ** 1.2, kahve + (koyu - kahve) * np.clip((o - 0.5) / 0.5, 0, 1) ** 0.6)
renk *= 0.86 + 0.28 * ince[..., None]
Image.fromarray(np.clip(renk, 0, 255).astype("uint8")).save(CIKTI / "telve.png")
Image.fromarray((np.clip(o[..., 0] * (0.55 + 0.45 * ince) + 0.12 * (tane - 0.5) * o[..., 0], 0, 1) * 255).astype("uint8")).save(CIKTI / "telve-boy.png")

# Usturlap: oyma derinliği (koyu = oyuk). Derece bölmeleri, burç işaretleri, ince daireler.
N = 2048
im = Image.new("L", (N * 2, N * 2), 255)
d = ImageDraw.Draw(im)
M = N
P = lambda r, a: (M + r * M * math.cos(a), M + r * M * math.sin(a))
for r, w in ((0.955, 7), (0.875, 5), (0.70, 7), (0.685, 4), (0.44, 5), (0.20, 5)):
    d.ellipse([M - r * M, M - r * M, M + r * M, M + r * M], outline=0, width=w * 2)
for i in range(360):
    a = math.radians(i)
    u = 0.875 if i % 10 == 0 else 0.905 if i % 5 == 0 else 0.925
    d.line([P(u, a), P(0.955, a)], fill=0, width=9 if i % 10 == 0 else 5)
f = ImageFont.truetype(str(KAYNAK / "burc.ttf"), 250)
for i, h in enumerate("♈♉♊♋♌♍♎♏♐♑♒♓"):
    a = math.radians(i * 30 + 15) - math.pi / 2
    d.line([P(0.70, a - math.radians(15)), P(0.875, a - math.radians(15))], fill=0, width=10)
    kat = Image.new("L", (460, 460), 0)
    ImageDraw.Draw(kat).text((230, 230), h, font=f, fill=255, anchor="mm")
    kat = kat.rotate(-math.degrees(a) - 90, resample=Image.BICUBIC)
    px, py = P(0.785, a)
    im.paste(0, (int(px - 230), int(py - 230)), kat)
for k in range(9):  # iç yay ağı
    r = 0.12 + k * 0.05
    cx, cy = M, M - 0.18 * M
    d.ellipse([cx - r * M, cy - r * M, cx + r * M, cy + r * M], outline=0, width=6)
d2 = np.asarray(im.resize((N, N), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.1))).copy()
yy, xx = np.mgrid[0:N, 0:N]
Image.fromarray(d2).save(CIKTI / "usturlap.png")

# Oyma sayılar (yaşam yolu) ve soru işareti: fildişi taşın üstünde.
brico = ImageFont.truetype(str(KAYNAK / "brico.ttf"), 620)
try:
    brico.set_variation_by_axes([72, 760, 80])
except Exception as e:
    print("eksen", e)
for s_ in ["1", "2", "3", "4", "5", "6", "7", "8", "9", "11", "22", "33", "soru"]:
    im = Image.new("L", (1024, 1024), 255)
    d = ImageDraw.Draw(im)
    yazi = "?" if s_ == "soru" else s_
    f = brico if len(yazi) == 1 else brico.font_variant(size=520)
    try:
        f.set_variation_by_axes([72, 760, 80])
    except Exception:
        pass
    kutu = d.textbbox((0, 0), yazi, font=f)
    d.text((512 - (kutu[0] + kutu[2]) / 2, 512 - (kutu[1] + kutu[3]) / 2), yazi, font=f, fill=0)
    im.filter(ImageFilter.GaussianBlur(2.2)).save(CIKTI / f"sayi-{s_}.png")

# Rehber madalyonları: kabartma (açık = yüksek).
for ad in ("selene", "orion", "nova"):
    im = Image.new("L", (1024, 1024), 0)
    d = ImageDraw.Draw(im)
    if ad == "selene":
        d.ellipse([250, 210, 800, 760], fill=255)
        d.ellipse([400, 150, 900, 650], fill=0)
        for a_, r_ in ((640, 330), (720, 480), (560, 430)):
            d.regular_polygon((a_, r_, 26), 4, rotation=45, fill=255)
    elif ad == "orion":
        yild = [(330, 240), (680, 290), (440, 500), (512, 520), (584, 540), (360, 780), (700, 760), (520, 130)]
        for i, j in ((0, 2), (1, 4), (2, 3), (3, 4), (2, 5), (4, 6), (0, 7), (1, 7)):
            d.line([yild[i], yild[j]], fill=150, width=12)
        for i, (px, py) in enumerate(yild):
            u = 44 if i in (0, 6) else 30
            for k in range(4):
                a = k * math.pi / 2
                d.polygon([(px + u * 1.7 * math.cos(a), py + u * 1.7 * math.sin(a)), (px + u * 0.35 * math.cos(a + 0.8), py + u * 0.35 * math.sin(a + 0.8)), (px, py), (px + u * 0.35 * math.cos(a - 0.8), py + u * 0.35 * math.sin(a - 0.8))], fill=255)
    else:
        for k in range(8):
            a = k * math.pi / 4 - 0.4
            r = 210 if k % 2 == 0 else 110
            cx, cy = 640, 380
            d.polygon([(cx + r * math.cos(a), cy + r * math.sin(a)), (cx + 40 * math.cos(a + 0.4), cy + 40 * math.sin(a + 0.4)), (cx, cy), (cx + 40 * math.cos(a - 0.4), cy + 40 * math.sin(a - 0.4))], fill=255)
        for k in range(5):
            o_ = (k - 2) * 46
            d.line([(560 + o_ * 0.8, 470 + o_ * 0.8 + 10), (240 + o_ * 1.15, 800 + o_ * 0.55)], fill=230 - abs(k - 2) * 40, width=20 - abs(k - 2) * 4)
    im.filter(ImageFilter.GaussianBlur(4)).save(CIKTI / f"rehber-{ad}.png")
print("doku tamam")
