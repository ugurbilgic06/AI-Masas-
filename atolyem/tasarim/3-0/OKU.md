# Atölyem 3.0 tasarım taslakları (22 Ara 2026)

Üst seviye tasarım isteği için çizilen dört görünüş (Vitrin, Sahne, El işi, Dergi) ve ilk soru sayfası.

- `taslak/`: her görünüşün ana sayfası ve canlı dersi (`vitrin.html`, `sahne.html`, `dokuma.html` = El işi, `dergi.html`), hocanın hâlleri (`hoca.html`), ders düzenleri (`duzen.html`), dokular (`doku.html`), üç boyutlu zincir (`uc.html`). Yazı tipleri ve three.js için bu klasörde `npm i`.
- Çekim: `node cek.mjs vitrin sahne ...`, dokular `node doku.mjs`, üç boyutlu model `node uc.mjs`; ikisi de `g/` içine PNG yazar, taslaklar WebP okur.
- Soru sayfası: `sablon.html` + `kur.py` → `sayfa/index.html`, görselleri `gorsel.py`, denemeleri `dene.mjs` ve `gor.mjs`.
- `codex/`: Mac 1'deki Codex'e verilen iş paketi (`ortak.md` ortak tarif, `is/` işler, `kos.sh` koşucu).

Yanıtlar gelmeden uygulama koduna başlanmaz.
