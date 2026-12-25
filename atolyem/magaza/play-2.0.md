# Atölyem 2.0.3 Android: Google Play metinleri ve form yanıtları (22 Ara 2026)

Play uygulaması 4973926046971213007 (com.vardan.atolyem, Vardan.Studios, varsayılan dil en-US, 1.0.0'da tr-TR idi). Yükleme, incelemeye gönderim, satış ve yayın Mirac'ın kart onayıyla yapılır (MK-012). Uzunluklar `node atolyem/magaza/metin-denetle-2.0.mjs` ile denetlenir.

## Durum (22 Ara 09.00 UTC): GÖNDERİLDİ, Google incelemesinde

- Mirac'ın onayları: 07.18 UTC "Evet, gönder ve yayınla" (1.0.0'ın yerine 2.0.3, onaylanınca 169 ülkede satış), 08.48 UTC "Evet, kabul et" (IARC kullanım koşulları).
- 08.54: 1.0.0 (9) "Remove changes" ile incelemeden çekildi. 08.59: 14 değişiklik tek seferde gönderildi: üretim 67 (2.0.3) tam dağıtım, 169 ülke, kapalı test (Alpha) 67, mağaza sayfası iki dilde (varsayılan en-US), içerik derecesi, hedef yaş 18+, gizlilik adresi, Data safety, Trader status. Google önce 14 dakikaya kadar hızlı denetim yapar, geçince incelemeye kendisi alır; inceleme genellikle 7 güne kadar.
- Yönetilen yayın AÇIK: onay gelince "Publish" denmeden yayına girmez. Publish Mirac'ın 07.18 onayının içinde.
- İnceleme sürerken yeni değişiklik gönderilirse süre son gönderimden yeniden sayılabilir (Play Console Help 9859654). Gerekirse önce "Remove changes", sonra tek seferde gönder.
- 1.0.0 YAYINLANMAZ: yaş hedefi 13+, eski tasarım. Gemini API 18 yaş altını yasakladığı için 2.0'dan beri uygulama 18+.
- Paket: `atolyem-derleme` dalındaki `atolyem-2.0.3-67-imzasiz.aab` (kaynak `5ac4ed37`, derleme 50993077907), yükleme anahtarıyla imzalı hâli Play'de. Android 13, 15, 16 ve 17 öykünücüsünde gerçek dersle bütün denetimler geçti (22 Ara 07.04 UTC, çalıştırma 50994747663; sunucu 0.13.9 ile 16 ve 17, 50999679463; 0.13.10 ile 16'da tamamı, 15'te öykünücünün Pixel Launcher donma penceresinin örttüğü karşılama denetimi dışında tamamı, 51014853558). Yerel kitaplık (.so) yok: 16 KB sayfa boyu şartı etkilemez. targetSdk 37.

## Kalan sıra

1. OpenRouter anahtarında 5 $'dan çok kaldığına arada bak: incelemeci ücretsiz kullanıcıdır (08.49'da 37,03 $).
2. Onaylanınca Publishing overview'da "Publish"; sunucuda `magaza_android` 1, sitede Google Play düğmesi (ayrıntı /mnt/project-files/site-uygulama-karti/atolyem/OKU.md).

## Sonraki sürümler için notlar

- Abonelik ürünü, faturalandırma izni olan bir paket yüklenmeden tanımlanamıyor.
- Türkiye fiyatı vergisiz girilir (÷1,2): 291,66 = 349,99 TL; 2499,99 = 2.999,99; 416,66 = 499,99; 83,33 = 99,99; 208,33 = 249,99.
- "Save" yalnız Publishing overview'a koyar; Google'a giden tek adım oradaki "Submit … changes for review".
- Varsayılan dil değişince simge yeni varsayılan dilde yeniden seçilir.

## Google Play, Türkçe (tr-TR)

### Ad
Atölyem: Canlı El İşi Hocası

### Kısa açıklama
Kamerayı aç, yapay zekâ hocan işini görsün: örgü, nakış, boncuk ve kil

### Uzun açıklama
`surum-2.0.md` içindeki App Store açıklamasının aynısı. Son üç satırdaki adresler: atolyem.vardan.systems/gizlilik, /kosullar, info@vardan.systems.

### Sürüm notu
Atölyem 2.0: el işinin her dalı tek atölyede.
- Yeni atölyeler: Nakış, Boncuk ve takı, Kil. Toplam 47 proje.
- Keşfet: dünyada öne çıkan işler. Dokun, hocanla yap.
- Fotoğraftan yap: beğendiğin işin fotoğrafından tekniği ve adımları çıkarır.
- Ütü boncuğu: sevdiğin bir resmi desene çevir.
- Hoca kaldığın yeri hatırlar; bağlantın kopsa da ders sürer.
- Canlı ders ve fotoğraf özellikleri 18 yaş ve üzeri için.

## Google Play, English (en-US)

### Name
My Workshop: Crochet & Crafts

### Short description
Live AI teacher that sees your work: crochet, knitting, embroidery, beads, clay

### Full description
The App Store description in `surum-2.0.md`, unchanged.

### Release notes
My Workshop 2.0: every craft in one workshop.
- New workshops: Embroidery, Beads and jewelry, Clay. 47 projects in all.
- Discover: crafts trending around the world. Tap one and make it with your teacher.
- From a photo: get the technique and steps from a photo of a piece you like.
- Fuse beads: turn a picture into a pattern.
- Your teacher remembers where you left off, and lessons survive a lost connection.
- Live lessons and photo features are for ages 18 and up.

## Görseller

Türkçe `gorseller-2.0/play-1..6.png`, İngilizce `gorseller-2.0-en/play-1..6.png` (1080×2160), tanıtım görseli `play-tanitim-1024x500.png` (iki dilde ayrı), simge `gorseller/play-simge-512.png` (değişmez). Play'in yapay zekâ etiketi 15 görselin hepsinde var: karelerdeki proje ve kamera fotoğrafları ile simge yapay zekâ ile üretildi.

## Ürünler ve fiyatlar

| Play kimliği | Tür | Türkiye | Öbür ülkeler (ABD tabanı) | Verdiği |
|---|---|---|---|---|
| atolyem_hoca, temel plan aylik | Abonelik, aylık | 349,99 TL | 6,99 $ | Ayda 45 dakika |
| atolyem_hoca, temel plan yillik | Abonelik, yıllık | 2.999,99 TL | 59,99 $ | Ayda 45 dakika |
| atolyem_usta, temel plan aylik | Abonelik, aylık | 499,99 TL | 9,99 $ | Ayda 65 dakika |
| atolyem_ek_10 | Tek seferlik, tüketilebilir | 99,99 TL | 1,99 $ | 10 dakika, süresi dolmaz |
| atolyem_ek_30 | Tek seferlik, tüketilebilir | 249,99 TL | 4,99 $ | 30 dakika, süresi dolmaz |

Kimlikler RevenueCat'teki (proj239d25c8, Android app565a6918f1) `atolyem_hoca:aylik`, `atolyem_usta:aylik`, `atolyem_hoca:yillik` ile birebir aynı olmalı. Vergi kategorisi "Digital app sales". Hepsi "Service" sınıfında (AB cayma hakkı kuralı için; ek dakika da canlı hizmettir). Tek seferlik ürünlerin satın alma seçeneği `satin-al`, "Backwards compatible" açık. Yıllık planın ödeme gecikmesi süresi 14 gün.

## Ülkeler

169 yer açık. Kapalı: Çin, Hong Kong, Makao, Rusya, Belarus, Myanmar, Afganistan (Play'de yalnız "Rest of World" içinde), İran, Küba. Dayanak: aistudio.google.com/docs/available-regions (22 Ara 07.56 UTC'de okundu: açık 169 yerin hepsi listede).

## Uygulama içeriği formları

- Target audience: yalnız 18 and over (bugün 13+ yazılı). "Restrict Minor Access" açık. Çocuklara çekici mi: hayır.
- Content rating (IARC), 22 Ara'da verilen yanıtlar, e-posta info@vardan.systems, "All Other App Types": Downloaded App HAYIR; User Content Sharing HAYIR; Online Content EVET (canlı hoca ve proje listesi sunucudan gelir), altındaki şiddet, cinsellik, küfür, uyuşturucu HAYIR; yaş kısıtlı ürün HAYIR; konum paylaşımı HAYIR; dijital satın alma EVET (1.0.0'da yoktu), rastgele içerik HAYIR; para ödülü ya da NFT HAYIR; tarayıcı ya da arama motoru HAYIR; eğitim ürünü EVET. Sonuç: Brezilya L, ESRB Everyone, PEGI 3, USK 0, genel 3+, hepsinde "In-App Purchases". Form üretken yapay zekâyı ayrıca sormadı. İlk adımdaki IARC koşulları kutusu Mirac'ın onayını ister.
- Ads: yok. Advertising ID: kullanılmıyor (paketin manifestinde AD_ID izni yok). Health, Financial features, Government: yok (değişmez).
- Privacy policy: https://myworkshop.si/privacy (varsayılan sayfa dili İngilizce olduğu için 22 Ara'da /gizlilik'ten çevrildi; iki uygulama adını da anar, Türkçe aydınlatma metnine bağlantısı var). Terms of Service: https://myworkshop.si/terms.

### Uygulama erişimi (EN, Play'e girilen metin, 499 karakter)

Ad: "No account needed, free allowance"

> No sign-in and no codes. Choose Türkçe or English, tick both consent boxes (one confirms age 18+) and continue: every screen is open. Each install gets 10 free live minutes and 1 free photo reading, so every feature can be reviewed without paying; plans and packs only add more of the same. Live lesson: Discover > Start on the first-lesson card > Start lesson > allow camera and microphone > Call the teacher. Photo: middle tab. Plans and packs: minutes chip at the top right. Internet is required.

### Data safety

| Tür | Durum | Amaç | Ne |
|---|---|---|---|
| Photos and videos: Photos, Videos | Var | App functionality | Canlı derste kamera kareleri; desen ve fotoğraftan yap fotoğrafları |
| Audio: Voice or sound recordings | Var | App functionality | Yalnız canlı derste |
| App activity: App interactions | Var | App functionality, Analytics | Ders kayıtları; kimliksiz günlük açılış sayacı |
| App activity: Other user-generated content | Var | App functionality | Okunan ya da oluşturulan desen, hocanın hafıza notu |
| Device or other IDs | Var, amaç eklenir | App functionality, Analytics, Fraud prevention | Uygulamanın ürettiği rastgele kimlik; günlük cihaz sayısı ve ücretsiz sürenin yeniden başlamaması |
| Financial info: Purchase history | EKLENECEK | App functionality, Analytics, Fraud prevention | Abonelik ve ek dakika (RevenueCat); kapatılamaz |
| Location: Approximate location | EKLENECEK | App functionality, Analytics | Yalnız ülke: RevenueCat, IP adresinden belirler; konum izni istenmez, kesin konum yok |

- Hepsi "collected"; "shared" yok (Google, OpenRouter ve RevenueCat adımıza işleyen hizmet sağlayıcı). "Processed ephemerally" işaretlenmez: Google kötüye kullanım denetimi için 55 güne kadar tutabilir.
- Aktarımda şifreleme: evet. Silme: uygulamada "Verilerimi sil" ve https://myworkshop.si/delete-data.
- Kaynak: revenuecat.com/docs, "Google Play's Data Safety" (satın alma geçmişi ve IP'den ülke zorunlu yazıyor).
