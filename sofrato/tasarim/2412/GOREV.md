# Görev: Sofrato 1.0.0 (7) sonrası, kullanıcı geri bildirimi (24 Aralık 2026)

Çalışma klasörü: depo kökü (dal `claude/project-thread-znysq4`), kod `sofrato/uygulama` (Svelte 5 + TS).
Kurallar `sofrato/uygulama/OKU.md`. Deneme düzeni `sofrato/deneme/OKU.md`.

## Sınırlar
- Yalnız `sofrato/uygulama/**` ve `sofrato/deneme/**` değişir. `sofrato/sunucu`, `sofrato/web`, `sofrato/store-kit`,
  iş akışları ve sürüm numaraları DEĞİŞMEZ. Sunucu uçları olduğu gibi kullanılır. Yeni npm paketi yok.
- Var olan davranış, kayıt biçimi (`localStorage` "sofrato"), tarif kimlikleri ve adım sırası bozulmaz.
- Her yeni ekran yazısı `t()` ile, "sen" diliyle. Anahtarlar `src/diller/` altındaki 40 dilin hepsine doğal çeviriyle
  eklenir (yer tutucular `{0}` korunur), sonra `npm run metinler`. Var olan çevirilerin satırlarına dokunma.
- `npm run kontrol` ve `npm run build` geçmeli.

## Geri bildirim
"Falafel köfte tarifi Keşfet'te yok, ama şefle konuşurken sordum, biliyor. Şefle konuşmadan önce seçtiğim yemeğin
malzeme listesi ve tarifi yazılı gelmeli, hatta şefle yaparken bile görünür olmalı. Şefi istediğim zaman
durdurabileyim; vaktim harcanmıyor hissi olsun, tuzağa düşmüş hissetmeyeyim. Yemek ara düğmesi ilk sayfada olmalı.
Şef okuluna basınca liste açılsın; kaydırma kalsın ama uzun kalıyor."

## A. Ana sayfada "Yemek ara" (ekranlar/Mutfak.svelte)
- `.giris` bölümünün en üstünde (servis uyarısından sonra) arama alanı görünümlü tam genişlik düğme: "ara" simgesi +
  `t("Yemek ara")`.
- Dokununca Keşfet sıfır seçimle açılır ve arama kutusu odaklanır, klavye açılır. iOS için odak aynı dokunuşun içinde
  verilmeli (`kesfeteGit(null)`, `flushSync()`, sonra girişe `focus()`). Başka yoldan Keşfet'e girince odak yok.

## B. Keşfet'te bulunmayan yemek (ekranlar/Kesfet.svelte, cekirdek/dolap.svelte.ts)
- Arama sonuçlarına telefonda kayıtlı şef/okutulan tarifler (`desenler()`) de girsin (ad, açıklama, malzeme;
  `tarifAra` ile aynı Türkçe harf kuralları). Kategori seçiliyken girmez.
- Arama metni (kırpılmış) 3 karakter ve üstüyse ve adı arananla birebir aynı bir sonuç yoksa:
  - sonuç yoksa: boş durumda ilk ve asıl düğme `t("“{0}” tarifini şefe yazdır", q)`; "Süzgeçleri temizle" ikinci kalır.
  - sonuç varsa: listenin altında `t("Aradığın bu değil mi?")` + aynı düğme.
- Düğme yeni `aramaTarifi(baslik)` işlevini çağırır: `dolapIste("tarif", {cihaz, malzemeler: [], temel, oneri:
  {baslik, alt: ""}, profil, kaynak: "sor"})` (sunucu `kaynak:"sor"` ile boş malzemeyi kabul ediyor), sonra
  `sohbetTarifi` ile aynı saklama. Beklerken düğme kapalı ve `t("Şef tarifi yazıyor…")`; başarıda tarif sayfası açılır
  (kullanıcı bu arada ekrandan çıktıysa yalnız saklanır, yönlendirilmez); hatada düğmenin altında neden.
- `sefOnerisiAcik()` false ise düğme görünmez. Yaş engeli `dolapIste` içinde zaten var.

## C. Yazılı tarif hep elde (ekranlar/Tarif.svelte, ekranlar/Canli.svelte, paneller/AdimlarPaneli.svelte)
- Tarif sayfasında her adımın anlatımı dokunmadan görünsün; dokunmak yine geniş fotoğrafı ve ipucunu açıp kapatsın.
- Canlı pişirmede "Adımlar" düğmesi ve panel başlığı "Tarif" olsun. Panelin başında "Malzemeler" (kişi sayısına göre,
  Tarif.svelte ile aynı `miktarYaz`/`malzemeNotu`; aynı kodu iki kez yazma); "Tüm adımlar" listesinde her başlığın
  altında anlatım yazsın. Panel açmak şefi bitirmez, bekletmez. Sofra (birden çok yemek) ve okul dersinde de bozulmasın.
- Adım kartında anlatımın altında dokununca aynı paneli açan malzeme satırı (adlar ve miktarlar, en çok 2 satır,
  üç nokta). Yalnız tarifli pişirmede ve malzeme varsa. 360×640'ta kumanda düğmeleri ekranda kalmalı.

## D. Şefi durdur (ders/motor.svelte.ts, ekranlar/Canli.svelte, tasarim/simgeler.ts)
- Yeni mola türü "elle" ve `durdur()`: ders başladıysa ve hâl "canli" ya da "baglaniyor" iken. Bekleyen yeniden
  bağlanmayı iptal eder, kanalı `beklemeyeAl` gibi kapatır (süre işlemez), hâl "bekliyor".
- "elle" molasında: ses şefi ÇAĞIRMAZ (`mikrofonParcasi`), arka plandan dönüş kendiliğinden SÜRDÜRMEZ
  (`gorunurluk`), süresi dolan zamanlayıcı SÜRDÜRMEZ (bildirim/not yine olur, `uyandiran` yazılır, sürdürünce şef
  bakar). Yalnız "Devam et" sürdürür; ara 1 dk'yı geçtiyse arka plan molasındaki gibi `dondu` gider.
  45 sn arka planda duraklatma ve `MOLA_SON_MS` sonu olduğu gibi kalır.
- Kumandaya "Durdur" düğmesi (serbest ve acil pişirmede de); yeni "duraklat" simgesi (iki dikey çubuk; var olan "dur"
  karesi "Sözünü kes"te kalıyor). 320 px genişlikte dört düğme sığmalı.
- Mola ekranı ("elle"): başlık `t("Şefi durdurdun")`; yazı `t("Süren işlemiyor. Devam et'e dokunana kadar şef beklemede kalır; konuşman onu çağırmaz.")`;
  büyük kalan süre; "Devam et" ve "Pişirmeyi bitir".
- Üstteki süre plakası hâl "bekliyor" iken (her mola türünde) duraklat simgesi gösterir ve
  `aria-label` = `t("Süre durdu, kalan {0}", ...)`.

## E. Şef okulu (ekranlar/Mutfak.svelte, ekranlar/Okul.svelte)
- Ana sayfadaki Şef okulu bölümünde başlık satırının tamamı (simge, ad, ders sayısı, ok) tek büyük düğme: Okul'u açar.
  Yatay kaydırma kalır ama kısalır: bitmemiş sıradaki 3 ders + sonda `t("Tüm dersler")` kartı.
- Okul ekranında ders listesi en üste gelir: başlık, tek satır ilerleme ("x/9 ders"), küçük "Sıradaki ders" satırı
  ("Derse başla" düğmesiyle), sonra ders listeleri; karne listelerin altına iner. İçerik silinmez.

## Denemeler
- `npm run kontrol`, `npm run build`; gerekli birim testleri ekle (duraklat mantığı, arama).
- `sofrato/deneme` betiklerinde değişen seçicileri güncelle (uc, dolap, okul, ilk, sor, hazirlik, devam) ve yeni
  `sofrato/deneme/geribildirim.mjs` yaz: ana sayfa araması, "falafel" ile şefe yazdır (sahte model), tarif sayfasında
  anlatımlar, canlıda Tarif paneli ve malzeme satırı, Durdur (bağlantı kapanır, sahte kameradaki/mikrofondaki ses
  çağırmaz, Devam et sürdürür), Şef okulu. Sunucu/tarayıcı denemeleri bu makinede çalışmıyorsa çalıştırma; yaz ve bırak.
