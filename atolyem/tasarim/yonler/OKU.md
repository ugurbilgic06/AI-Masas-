# Atölyem yeniden tasarım: üç yön (19 Ara 2026)

Dört ekranlık (Masa, Proje, Canlı ders, Ders sonu) tıklanmaz taslaklar.
Öneri belgesi: https://claude.ai/artifact/Arhgd4XTP8MaceKqDVz129

- `a-desen-defteri`: kâğıt beyazı, siyah yazı, proje rengi; Archivo + JetBrains Mono (önerilen)
- `b-renkli-yumak`: proje rengi zemin; Bricolage Grotesque + Instrument Sans
- `c-studyo`: koyu zemin, turuncu vurgu; Schibsted Grotesk + IBM Plex Mono

Düzenleme `*.kaynak.html` dosyalarında yapılır. `python3 uret.py` ortak simgeleri
(`ortak-svg.html`) ve durum çubuğunu ekleyip `*.html` üretir. `node cek.mjs <ad> [ölçek]`
Playwright ile pano ve telefon görüntülerini /tmp/tasarim/ altına çeker.
Fotoğraflar `../gorsel/` (OpenRouter, Nano Banana 3; yayında yapay zekâ etiketi gerekir).
