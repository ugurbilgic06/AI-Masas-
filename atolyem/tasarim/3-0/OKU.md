# Atölyem 3.0 tasarım taslakları (22 Ara 2026)

Üst seviye tasarım isteği için çizilen dört görünüş (Vitrin, Sahne, El işi, Dergi) ve ilk soru sayfası.

- `taslak/`: her görünüşün ana sayfası ve canlı dersi (`vitrin.html`, `sahne.html`, `dokuma.html` = El işi, `dergi.html`), hocanın hâlleri (`hoca.html`), ders düzenleri (`duzen.html`), dokular (`doku.html`), üç boyutlu zincir (`uc.html`). Yazı tipleri ve three.js için bu klasörde `npm i`.
- Çekim: `node cek.mjs vitrin sahne ...`, dokular `node doku.mjs`, üç boyutlu model `node uc.mjs`; ikisi de `g/` içine PNG yazar, taslaklar WebP okur.
- Soru sayfası: `sablon.html` + `kur.py` → `sayfa/index.html`, görselleri `gorsel.py`, denemeleri `dene.mjs` ve `gor.mjs`.
- `codex/`: Mac 1'deki Codex'e verilen iş paketi (`ortak.md` ortak tarif, `is/` işler, `kos.sh` koşucu).

Yanıtlar gelmeden uygulama koduna başlanmaz.

## gorunus/ (22 Aralık, 20.05 UTC: soru sayfasındaki görünüşler)
Altı görünüşün ana sayfa ve canlı ders ekranı: vitrin, dergi, sahne, aski, dokuma (El işi), igne. Codex çizdi; ders ekranlarında hareket öne alındı, yazı ve düğmeler büyütüldü. Dosyayı tarayıcıda 390 x 844 aç. taslak/ içindeki vitrin, sahne, dokuma, dergi eski çizimlerdir. taslak/gorsel.py bu ekranların 2x kareleri ../gorunus/cik/ altındayken çalışır.

## codex2/ (23 Aralık: ikinci soru grubu)
Seçilen görünüş Sahne. On çizim işi (is/s-*.md, her biri 3 ya da 4 seçenek) ve dört usta portresi (portre.md). paket.tgz Mac'te açılır, `zsh kos.sh 6` koşar, yanıtlar cikti/s-*.json. g/ yeni görseller: atölye yamaları, koyu zemin için çizim, masa fotoğrafları. uret_is.py iş metinlerini kurar.
