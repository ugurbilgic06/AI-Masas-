# Tasarım görsellerini OpenRouter'ın imzalı medya adreslerinden indirir, küçültür ve gorsel/ altına yazar.
# GitHub Actions'ta çalışır (bulut konteyneri openrouter.ai'ye erişemiyor). Liste: getir.txt.
# Satır: "ad adres" → tasarim/gorsel/<ad>.jpg (en çok 1400 px).
#        "ad adres hedef GxY" → sofrato/<hedef> (G×Y'ye ortadan kırpılır, uygulamada kullanılacak boyut).
#        "ad adres hedef.pcm" → ham ses örneği olduğu gibi yazılır.
import io
import pathlib
import urllib.request

from PIL import Image, ImageOps

kok = pathlib.Path(__file__).parent
sofrato = kok.parent
gorsel = kok / "gorsel"
gorsel.mkdir(exist_ok=True)
hatalar = []
for satir in (kok / "getir.txt").read_text().splitlines():
    satir = satir.strip()
    if not satir or satir.startswith("#"):
        continue
    parca = satir.split()
    ad, url = parca[:2]
    hedef = (sofrato / parca[2]) if len(parca) > 2 else gorsel / f"{ad}.jpg"
    boyut = tuple(int(x) for x in parca[3].split("x")) if len(parca) > 3 else None
    if hedef.exists():
        continue
    try:
        istek = urllib.request.Request(url, headers={"User-Agent": "sofrato-tasarim"})
        with urllib.request.urlopen(istek, timeout=60) as r:
            veri = r.read()
        hedef.parent.mkdir(parents=True, exist_ok=True)
        if hedef.suffix == ".pcm":  # ses örneği (ham PCM): olduğu gibi yazılır, konteynerde dönüştürülür
            hedef.write_bytes(veri)
            print(ad, len(veri), hedef.relative_to(sofrato))
            continue
        im = Image.open(io.BytesIO(veri)).convert("RGB")
        if boyut:
            im = ImageOps.fit(im, boyut, Image.LANCZOS)
            im.save(hedef, quality=78, optimize=True, progressive=True)
        else:
            im.thumbnail((1400, 1400))
            im.save(hedef, quality=86, optimize=True, progressive=True)
        print(ad, im.size, hedef.relative_to(sofrato))
    except Exception as e:  # süresi dolmuş adres ya da ağ hatası: ötekiler yine insin
        hatalar.append(f"{ad}: {e}")
for h in hatalar:
    print("HATA", h)
