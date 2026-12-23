# Görev 2: ana sayfa ve atölyeler
Bakılacak: ana, aydinlik-ana, atolye, liste.
- `Kesfet.svelte`: marka + sağ üstte dil seçimi (zaten var); üstte atölye başına bir klip (kaydırınca ya da noktayla değişir, kendiliğinden de
  döner), atölye adı, öne çıkan projesi, seviye ve süre, "Canlı derse başla" (projenin `dersBaslat`'ı, dokunuşun içinde). Klipteki iş ile
  yazılan proje uyuşmalı: orgu=amigurumi-cilek, nakis=nakis-cicek-buketi, boncuk=boncuk-papatya-bileklik, kil=kil-mantar.
  Altında: "Kaldığın yer" YALNIZ yarım ders varsa (aydinlik-ana'daki gibi kartlar), "Bir saatte biter" (süresi 60 dk ya da az),
  "Hediye ve özel gün" (kategori `ozel-gun`), haftalık "Şu an öne çıkanlar" (var olan akış, yeni görünüşle), en altta kalan ders süresi,
  "Hesap ve ayarlar" ve (açıksa) davet kodu satırı. `UstMarka` yerine ana sayfada referanstaki başlık. "Canlı hoca şu an kapalı" uyarısı kalır.
- `Atolyeler.svelte`: atolye referansı (büyük yama + usta + proje sayısı, altta diğer üçü; dokununca atölye açılır; kaydırmayla büyük yama değişir).
- `Masa.svelte` ve `Katalog.svelte`: liste referansındaki iki sütunlu ürün ızgarası; bugünkü bölümleri (serbest ders, kendi desenin, raflar,
  kategoriler, fotoğraftan yap girişi) aynı görünüş diliyle korunur.
