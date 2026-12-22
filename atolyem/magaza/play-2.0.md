# Atölyem 2.0.3 Android: Google Play metinleri ve form yanıtları (22 Ara 2026)

Play uygulaması 4973926046971213007 (com.vardan.atolyem, Vardan.Studios, ana dil tr-TR). Yükleme, incelemeye gönderim, satış ve yayın Mirac'ın kart onayıyla yapılır (MK-012). Uzunluklar `node atolyem/magaza/metin-denetle-2.0.mjs` ile denetlenir.

## Durum (22 Ara 04.50 UTC)

- 1.0.0 (9) iç testte ve kapalı testte (Alpha) yayında, üretim sürümü yalnız Türkiye için 19 Ara 16.04 UTC'den beri incelemede. Yönetilen yayın açık: onay gelse de "Publish" denmeden yayına girmez.
- 1.0.0 YAYINLANMAZ: yaş hedefi 13+, eski tasarım. Gemini API 18 yaş altını yasakladığı için 2.0'dan beri uygulama 18+.
- İnceleme sürerken yeni değişiklik gönderilirse süre son gönderimden yeniden sayılır (Play Console Help 9859654; en çok 7 gün, bazen uzun). Bu yüzden 1.0.0 "Remove changes" ile çekilir, bütün 2.0 değişiklikleri tek seferde gönderilir.
- Abonelik ürünü, faturalandırma izni olan bir paket yüklenmeden tanımlanamıyor (Subscriptions sayfası "Upload a new APK" diyor). İzin 2.0.3 paketinde var, 1.0.0'da yok.
- Paket: `atolyem-derleme` dalındaki `atolyem-2.0.3-67-imzasiz.aab` (kaynak `5ac4ed37`, derleme 50993077907). Android 13, 15, 16 ve 17 öykünücüsünde gerçek dersle bütün denetimler geçti (22 Ara 07.04 UTC, çalıştırma 50994747663). Yerel kitaplık (.so) yok: 16 KB sayfa boyu şartı etkilemez. targetSdk 37.

## Sıra (onaydan sonra)

1. AAB'yi yükleme anahtarıyla imzala, iç teste yükle (iç test incelemesizdir).
2. Beş ürünü aç, fiyatları gir, etkinleştir; RevenueCat'te ürünlerin göründüğünü denetle.
3. Formlar: hedef yaş, içerik derecesi, uygulama erişimi; Data safety taslağı kayıtlı (22 Ara 05.07 UTC), Preview adımında "Save".
4. Mağaza sayfası: TR ve en-US metinleri ile 14 görsel taslak olarak kayıtlı (22 Ara 05.04 UTC). "Next" > "Label assets as created or edited using AI" > iki tanıtım görseli ve on iki ekran > "Label assets and submit". Sonra varsayılan dil en-US yapılır (Manage languages > Change default language): yoksa öteki ülkeler Türkçe sayfa görür.
5. Üretim: 1.0.0'ı incelemeden çek, 2.0.3'ü koy, ülkeleri aç, kapalı testi de 2.0.3'e taşı, hepsini birlikte gönder.
6. Onaylanınca "Publish"; sunucuda `magaza_android` 1, sitede Google Play düğmesi (ayrıntı /mnt/project-files/site-uygulama-karti/atolyem/OKU.md).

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

Türkçe `gorseller-2.0/play-1..6.png`, İngilizce `gorseller-2.0-en/play-1..6.png` (1080×2160), tanıtım görseli `play-tanitim-1024x500.png` (iki dilde ayrı), simge `gorseller/play-simge-512.png` (değişmez). Play'in "yapay zekâ ile üretildi" sorusu: karelerdeki proje ve kamera fotoğrafları yapay zekâ ile üretildi, 1-6 numaralı kareler ve tanıtım görseli "AI-generated" işaretlenir.

## Ürünler ve fiyatlar

| Play kimliği | Tür | Türkiye | Öbür ülkeler (ABD tabanı) | Verdiği |
|---|---|---|---|---|
| atolyem_hoca, temel plan aylik | Abonelik, aylık | 349,99 TL | 6,99 $ | Ayda 45 dakika |
| atolyem_hoca, temel plan yillik | Abonelik, yıllık | 2.999,99 TL | 59,99 $ | Ayda 45 dakika |
| atolyem_usta, temel plan aylik | Abonelik, aylık | 499,99 TL | 9,99 $ | Ayda 65 dakika |
| atolyem_ek_10 | Tek seferlik, tüketilebilir | 99,99 TL | 1,99 $ | 10 dakika, süresi dolmaz |
| atolyem_ek_30 | Tek seferlik, tüketilebilir | 249,99 TL | 4,99 $ | 30 dakika, süresi dolmaz |

Kimlikler RevenueCat'teki (proj239d25c8, Android app565a6918f1) `atolyem_hoca:aylik`, `atolyem_usta:aylik`, `atolyem_hoca:yillik` ile birebir aynı olmalı. Vergi kategorisi "Digital app sales".

## Ülkeler

169 yer açık. Kapalı: Çin, Hong Kong, Makao, Rusya, Belarus, Myanmar, Afganistan (Play'de yalnız "Rest of World" içinde), İran, Küba. Dayanak: ai.google.dev/gemini-api/docs/available-regions; gönderimden hemen önce liste yeniden okunur.

## Uygulama içeriği formları

- Target audience: yalnız 18 and over (bugün 13+ yazılı). "Restrict Minor Access" açık. Çocuklara çekici mi: hayır.
- Content rating (IARC): "All other app types"; şiddet, cinsellik, küfür, kumar, korku, nefret, alkol ve tütün yok; kullanıcılar birbiriyle etkileşmez, konum paylaşılmaz, sınırsız web erişimi yok; DİJİTAL SATIN ALMA VAR (1.0.0'da yoktu). Üretken yapay zekâ sorulursa: evet, el işi konusuyla sınırlı sesli hoca; uygunsuz yanıt ders panelinden, özet ekranından ve Ayarlar'dan bildirilir.
- Ads: yok. Advertising ID: kullanılmıyor (paketin manifestinde AD_ID izni yok). Health, Financial features, Government: yok (değişmez).
- Privacy policy: https://atolyem.vardan.systems/gizlilik (değişmez).

### Uygulama erişimi (EN)

> No sign-in, no codes. Everything works right after install: choose Türkçe or English on the first screen, check both consent boxes (the user confirms being 18 or older) and continue. Every install gets 10 free live minutes once; nothing else is behind the paywall except more live minutes. To start a lesson: Discover tab, "Start" on the first-lesson card, "Start lesson", allow camera and microphone, "Call the teacher". From a photo: the middle tab. Subscriptions and one-time extra minute packs: tap the minutes chip at the top right. Internet is required; works from any network.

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
- Aktarımda şifreleme: evet. Silme: uygulamada "Verilerimi sil" ve https://atolyem.vardan.systems/veri-silme.
- Kaynak: revenuecat.com/docs, "Google Play's Data Safety" (satın alma geçmişi ve IP'den ülke zorunlu yazıyor).
