# Masadaki nesneler

`uygulama/src/tasarim/nesne/*.webp` elle çizilmez, bu klasördeki kodla üretilir. Hazır model, stok görsel ya da yapay zekâ görseli yoktur.

1. `doku.py <kaynak> <doku>`: tabak deseni, telve, usturlap, sayı ve madalyon dokuları (numpy, Pillow).
2. `uret.py <kaynak> <doku> <uygulama/src/okuma/deste> <çıktı> [nesne|hepsi] [örnek] [ölçek]`: nesneleri Blender'da (`pip install bpy`) modelleyip Cycles ile çizer.
3. `ay.py <ay.jpg> <çıktı/ay.webp>`: Ay'ın görünen yüzü. Evrenin gölgesi uygulamada, `AyEvresi.svelte`'te düşer.
4. `kumas.py <uygulama/src/tasarim/nesne>`: örtünün iki dokusu.
5. `yerlestir.py <çıktı> <uygulama/src/tasarim/nesne>`: resimleri uygulamaya koyar, küçük boylarını (`-k`) üretir.

Kaynaklar (`<kaynak>` klasörü, depoda değil): `ay.jpg` NASA/GSFC/Arizona State University LROC haritası (kamu malı); `tc.ttf` Noto Serif TC (SIL OFL 1.1), yalnız paraların yazısı; `brico.ttf` ve `burc.ttf` uygulamanın kendi yazı tipleri. Kart yüzleri uygulamanın kendi destesidir.
