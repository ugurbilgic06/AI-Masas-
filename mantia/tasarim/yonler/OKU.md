# Tasarım yönleri (25 Aralık 2026)

Üç yön, her biri ana ekran, okuma ve sonuç; açık ve koyu. Hepsi yan yana: `yan-yana.jpg`. Metinler uygulamanın kendi
metinleri ve `deneme/girdi/okumalar.en.json` içindeki okumalardır; gökyüzü 25 Aralık 2026 için hesaplandı.

- **A · Masa** (`kaynak/a-masa.html`): okuma türleri masadaki nesneler. Bricolage Grotesque.
- **B · Takvim yaprağı** (`kaynak/b-takvim.html`): her gün ve her okuma bir takvim yaprağı. Sofia Sans Extra Condensed, Literata.
- **C · Kadran** (`kaynak/c-kadran.html`): okuma türü kadran çevrilerek seçilir (sürüklenir). Hanken Grotesk.

Okuma ekranları yalnız örnektir; `Canli.svelte` değişmedi. Yazı tiplerinin hepsi OFL lisanslıdır.

Bugünkü ekranların zayıf yanları:

1. Lacivert, altın ve tırnaklı yazı türün kalıbı; uygulamayı ötekilerden ayırmıyor.
2. Yedi okuma aynı kartla alt alta; ilk bakışta biri tam görünüyor, kahve ve tarot aşağıda kalıyor.
3. Ay kartı Oku ve Bugün ekranlarında yineleniyor.
4. Sonuç ekranı uzun yazı; fincandaki şekil ile anlatılan söz arasındaki bağ görünmüyor.
5. Her şey kenarlıklı kutunun içinde; önemli olan ile ikincil olan aynı ağırlıkta.
6. Abonelik ekranında satın alma düğmesi 390x844'te ilk görünümün altında (865. piksel).

Derleme: `node derle.mjs <node_modules> <çıktı> --cek` (Fontsource paketleri ayrı bir klasöre kurulur).
