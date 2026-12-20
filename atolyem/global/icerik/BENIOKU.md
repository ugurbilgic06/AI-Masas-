# Willow Workshop içerik paketi (İngilizce, 1.2)

Atölyem'in İngilizce sürümü için içerik. Uygulama ve sunucu kodu geliştirme dalında (claude/project-thread-bl9i9y);
bu klasör yalnız metin ve veri verir, bağlama işi o dalda yapılır.

## Dosyalar
- `terimler.json`: ABD ve İngiltere terim sistemleri. US sc = UK dc, US hdc = UK htr, US dc = UK tr, US tr = UK dtr,
  US sl st = UK ss, US yo = UK yrh; bind off = cast off, stockinette = stocking stitch, gauge = tension.
  Tığ ve şiş ölçüleri (mm + ABD harfi/numarası), ip kalınlığı (CYC numarası / ply), uzunluk (in + cm / cm), yazım (color/colour).
  Ülkeye göre varsayılan sistem: `ulke_varsayilan` (ABD, Kanada, Porto Riko: us; diğer İngilizce ülkeler: uk).
- `projeler.en.kaynak.json`: 9 projenin İngilizce kaynağı, `{jeton}`larla. Kimlikler, adım sırası ve adım sayısı
  `web/projeler.json` ile aynı (66 adım). `kontrol` alanları hocaya talimattır, kullanıcıya gösterilmez.
- `projeler.en-US.json`, `projeler.en-GB.json`: üretilmiş kataloglar, `web/projeler.json` biçiminde
  (+ `dil`, `terimler`). Elle düzenlenmez; kaynağı düzenleyip `node atolyem/global/araclar/projeler-uret.mjs` çalıştırılır.
- `hoca-en.mjs`: canlı hocanın İngilizce metinleri: `talimat(proje, adim, devam, sistem)`, `adimMetni`, `ARACLAR`
  (ad ve parametreler Türkçeyle aynı), selamlama, ders içi istekler, araç çıktıları, `desenTalimat(sistem)`, desen yedek metinleri.
  Dosyanın başında worker.js satır karşılıkları var. Yeni derste hoca ilk cümlede yapay zekâ olduğunu söyler.
- `magaza.en.md`: App Store ve Google Play İngilizce sayfa metinleri, ekran görüntüsü yazıları; abonelik bloğu satış açılınca eklenir.

## Bağlama önerisi (geliştirme dalı için)
1. Uygulama, cihaz dili İngilizceyse `dil=en` ve terim sistemini (`us`/`uk`, Ayarlar'dan değişir) `/api/canli` ve `/api/projeler` isteğine ekler.
2. Sunucu `dil=en` için kataloğu `projeler.en-US.json` ya da `projeler.en-GB.json`'dan okur, talimat ve ders içi metinleri `hoca-en.mjs`'ten alır.
   Ses: İngilizce için ayrı ses ayarı (`ses_en`) düşünülebilir.
3. "Kendi desenin": `desenTalimat(sistem)` kullanılır; JSON şeması, `dal` ve `seviye` kodları aynı kalır, ekranda İngilizcesi `terimler.json`'dan gösterilir.
4. Kullanıcıya dönen sunucu hata metinleri (`hata`, `neden` alanları) de İngilizceye çevrilmeli.

## Denetimler
- `node atolyem/global/araclar/projeler-uret.mjs --denetle`: kataloglar güncel mi, kimlik/adım eşleşmesi, açılmamış jeton, diğer sistemin terimi.
- `node atolyem/global/araclar/hoca-en-dene.mjs`: araç adları Türkçeyle aynı mı, iki sistemde talimatlar temiz mi.
- `node atolyem/global/araclar/magaza-denetle.mjs`: mağaza alan uzunlukları ve anahtar kelime tekrarları.
