"""Önce/sonra kolajı: üst sıra eski tasarım, alt sıra yeni tasarım.
kullanım: once-sonra.py cikti.jpg once_klasoru sonra_klasoru ad1:baslik1 ad2:baslik2 ..."""
import sys
from PIL import Image, ImageDraw, ImageFont

cikti, once, sonra = sys.argv[1:4]
ekranlar = [x.split(":", 1) for x in sys.argv[4:]]
G, Y = 390, 844          # tek ekran (1x)
bosluk, kenar, ust_bant, sol_bant = 28, 40, 70, 0
yazi_b = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 26)
yazi_k = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 20)
sira_bant = 46
W = kenar * 2 + len(ekranlar) * G + (len(ekranlar) - 1) * bosluk
H = kenar + ust_bant + 2 * (sira_bant + Y) + bosluk + kenar
k = Image.new("RGB", (W, H), (244, 244, 246))
d = ImageDraw.Draw(k)


def yukle(klasor, ad):
    im = Image.open(f"{klasor}/{ad}.png").convert("RGB")
    olcek = im.width / G
    im = im.crop((0, 0, im.width, int(Y * olcek)))
    return im.resize((G, Y), Image.LANCZOS)


y_once = kenar + ust_bant
y_sonra = y_once + sira_bant + Y + bosluk
for j, (ad, baslik) in enumerate(ekranlar):
    x = kenar + j * (G + bosluk)
    d.text((x, kenar + 18), baslik, font=yazi_b, fill=(11, 11, 15))
    for (klasor, y, etiket, renk) in [(once, y_once, "ÖNCE", (91, 94, 102)), (sonra, y_sonra, "SONRA", (10, 100, 240))]:
        d.text((x, y + 10), etiket, font=yazi_k, fill=renk)
        k.paste(yukle(klasor, ad), (x, y + sira_bant))
        d.rectangle([x - 1, y + sira_bant - 1, x + G, y + sira_bant + Y], outline=(214, 214, 220), width=1)
k.save(cikti, quality=86)
print(cikti, k.size)
