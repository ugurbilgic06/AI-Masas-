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

Sonuç (23 Aralık 12.00 UTC): `codex2/cikti/` Codex yanıtları (31 seçenek), `codex2/portre/` dört usta (Suna, Mina, Ela, Kaan; Codex'in görsel aracı), `codex2/sayfa/` soru sayfası üreticisi: `ac.py` (yanıt → HTML, `duzelt.py` düzeltmeleriyle), `cek.mjs` (çizdirme), `usta.py` (portre kesimi), `kur.py` + `metin.py` (sayfa), `dene.mjs` (31 deneme), `kritik.md` (eleştiri görevi).

Codex eleştirisinden sonra düzeltilenler: Göster ekranlarında ders cümlesi zincir çekmeye uydu ("İpi tığa dola, ilmekten çek."), Fotoğraftan yap'ta rıza metni uygulamadaki tam hâliyle ve rızasız düğmeler kapalı, ilk kart her sırada öneri, renk seçenekleri alt alta. Uygulanmayanlar: ders öğretmeni seçeneklerinde yazının yeri de değişiyor (yerleşimin kendisi), "İlk 10 dakika canlı ders ücretsiz" uygulamanın metni. Öneri: katalogda "arttırma" yazımı yaygın (projeler.json), doğrusu "artırma"; sonraki sürümde düzeltilebilir.

## Üçüncü grup (codex3/)
Seçilenler birleşmiş yedi ekran, hareket, ses, titreşim, ders sonu, aydınlık, simge, abonelik. Sıra: `python3 ac.py && python3 compose.py && node cek.mjs <süzgeç> && node film.mjs && python3 anim.py && python3 kur3.py && node dene.mjs`. Resimler (g/, sayfa/g/) depoda değil; sayfa ile birlikte durur.

## akis/ — dokunarak gezilen akış (23 Ara)

Sahibin üç gruptaki seçimleri tek sayfada: `akis/index.html` (13 ekran; uygulama doğrudan ana sayfayla açılır, onay yalnız ilk derste ya da fotoğraftan tarifte çıkar; ana sayfada dört atölyenin klibi, adım bitince tahta tık). Proje seçimli ilk açılış ekranı 23 Ara'da sahibin isteğiyle kalktı. Ekranlar `codex3/son/` ile `akis/t-akis.json`'dan; `proto.py` + `kabuk.html` birleştirir, `gez.mjs` dokunarak dener (30 denetim). Klipler fal'da üretildi (nano-banana-pro kare + Kling 2.5 turbo, toplam 3,60 $). Örnek ders Tığla fiyonk (katalogda 8 adım). `k-akis.md` eleştiri göreviydi.
