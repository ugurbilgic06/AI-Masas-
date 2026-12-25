"""Çizilen nesneleri uygulamaya koyar: python yerlestir.py <çizim klasörü> <uygulama/src/tasarim/nesne>. "-k": alt menü ve listeler için küçük boy."""
import pathlib, sys
from PIL import Image

kaynak, hedef = map(pathlib.Path, sys.argv[1:3])
hedef.mkdir(parents=True, exist_ok=True)
for d in sorted(kaynak.glob("*.webp")):
    r = Image.open(d)
    r.load()
    (hedef / d.name).write_bytes(d.read_bytes())
    if r.width <= 1200 and d.stem not in ("sahne", "paradon", "ay") and not d.stem.startswith("ortu"):
        k = r.crop(r.getbbox())
        k.thumbnail((144, 144), Image.LANCZOS)
        k.save(hedef / f"{d.stem}-k.webp", quality=84, method=6)
print(sum(f.stat().st_size for f in hedef.glob("*.webp")) // 1024, "KB")
