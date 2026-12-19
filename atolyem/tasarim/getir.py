# Tasarım görsellerini OpenRouter'ın imzalı medya adreslerinden indirir, küçültür ve gorsel/ altına yazar.
# GitHub Actions'ta çalışır (bulut konteyneri openrouter.ai'ye erişemiyor). Liste: getir.txt ("ad adres" satırları).
import io
import pathlib
import urllib.request

from PIL import Image

kok = pathlib.Path(__file__).parent
hedef = kok / "gorsel"
hedef.mkdir(exist_ok=True)
for satir in (kok / "getir.txt").read_text().splitlines():
    satir = satir.strip()
    if not satir or satir.startswith("#"):
        continue
    ad, url = satir.split()[:2]
    if (hedef / f"{ad}.jpg").exists():
        continue
    istek = urllib.request.Request(url, headers={"User-Agent": "atolyem-tasarim"})
    with urllib.request.urlopen(istek, timeout=60) as r:
        veri = r.read()
    im = Image.open(io.BytesIO(veri)).convert("RGB")
    im.thumbnail((1400, 1400))
    im.save(hedef / f"{ad}.jpg", quality=86, optimize=True, progressive=True)
    print(ad, im.size)
