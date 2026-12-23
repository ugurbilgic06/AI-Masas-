# Görev 1: temel (renk, yazı, ortak parçalar)
Bakılacak: ana, liste, proje, abonelik, aydinlik-ana.
- `tasarim/temel.css`: yeni renk ve yazı değişkenleri (koyu + aydınlık), düğmeler, üst çubuk, segment, yaprak, bildirim.
  Projenin ip rengi vurgusu (`--vurgu`) yeni tasarımdaki "her ürüne ayrı ışık rengi"ne dönüşür.
- `araclar/denetle.mjs`: gradyan ve bulanık ışık yasağını bilerek kaldır; "renk yalnız temel.css" ve "emoji yok" kalır. Varsa testini güncelle.
- Yazı tiplerini değiştir, eski font paketlerini `package.json`'dan çıkar (package-lock'u `npm uninstall --offline` ile güncelle; olmazsa bırak ve yaz).
- `Sekmeler`: yüzen menü (referanstaki gibi; seçili sekmede simge + ad). Simgeleri referans HTML'deki SVG'lerden al.
- `ProjeGorsel`, `ProjeKart`, `ProjeSatir`, `Ilerleme` (ilmek çizgileri), `OnayKutusu`, `Yaprak`, `UstMarka` yeni görünüşe.
- `icerik/gorseller.ts`: kesimleri `import.meta.glob` ile bağla; çağıranlar kesim mi fotoğraf mı olduğunu bilsin.
- Telefonun durum çubuğu yazısı koyu temada açık renk, aydınlıkta koyu olmalı (`cekirdek/platform.ts` durumCubugu ve kullanıldığı yerler).
- Titreşim yalnız ders adımı tamamlanınca kalır; diğer `titres()` çağrılarını kaldır (sahibinin seçimi).
