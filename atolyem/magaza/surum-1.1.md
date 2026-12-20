# Atölyem 1.1: mağaza metinleri ve görselleri

Hazırlık belgesi. Mirac 20 Ara 22.01 UTC'de 1.1'in İngilizce paketle, ABD dahil tüm ülkelerde satışa açık incelemeye gönderilmesini istedi; fiyatlar 22.10 UTC kartıyla kesinleşti. 1.0.0 iki mağazada da incelemedeyken 1.1 sürümü açılamaz ve yüklenmez. Her TestFlight/App Store yüklemesi Mirac'ın yazılı mesajıyla yapılır.

## Yenilikler

App Store ("Bu sürümdeki yenilikler") ve Google Play sürüm notu (ikisi de 500 karakter sınırına uyar).

Türkçe (446 karakter):

> Atölyem baştan yenilendi.
> - Yeni tasarım: büyük yazılar, sade ekranlar.
> - Hocanın sözleri altyazıda; örgü şeması ve ilmek sayacı hep görünür.
> - Kendi desenin: desenin fotoğrafını çek, hoca o desenle ders versin (Usta).
> - Yeni projeler: yılbaşı yıldızı, bardak altı, büyükanne karesi, minik çilek, lastik örgü.
> - Bitirdiğin işi paylaş; arkadaşını davet et, ikinize de 10'ar dakika.
> - Hoca ve Usta abonelikleri, süresi dolmayan ek dakika paketleri.

English (U.S.), Willow Workshop (393 karakter):

> Willow Workshop now speaks English.
> - A live AI teacher for crochet and knitting: it watches through your camera and talks you through each step.
> - US or UK crochet terms, your choice.
> - New design with captions, a stitch chart and a stitch counter.
> - Your own pattern: snap a photo and learn it with the teacher (Master plan).
> - Teacher and Master plans, plus extra minutes that never expire.

İngilizce ad, alt başlık, açıklama ve anahtar sözcükler: `../global/icerik/magaza.en.md` (denetim `node atolyem/global/araclar/magaza-denetle.mjs`). Gizlilik bağlantısı https://willow.vardan.systems/privacy, destek https://willow.vardan.systems/support.

## Görseller

Üretim: `gorsel-1.1.mjs` (Türkçe) ve `gorsel-1.1.mjs --dil=en` (İngilizce). Ekran görüntüleri yerel düzenden: Türkçe `../deneme/ekran.mjs`, İngilizce `../deneme/ingilizce.mjs`. 20 Ara'da güncel (Astra) tasarımla yeniden üretildi.

| Klasör | Dosyalar |
| --- | --- |
| `gorseller-1.1/` (Türkçe) | `apple-1..5.png` 6,9" (1290×2796), `apple63-1..5.png` 6,3" (1206×2622), `play-1..5.png` (1080×2160), `play-tanitim-1024x500.png` |
| `gorseller-1.1-en/` (İngilizce) | aynı adlar |

Türkçe sıra: 1 Hocan ilmeklerini görür (canlı ders), 2 Sen ör, hocan saysın (şema ve sayaç), 3 Yakından bak, hatayı yakala, 4 Kaldığın yerden devam et, 5 Hesap yok, hemen başla (ilk 10 dakika ücretsiz).
İngilizce sıra: 1 Your AI teacher sees your stitches, 2 You stitch, it keeps count, 3 From first chain to amigurumi (proje sayfası), 4 Pick up where you left off, 5 No account, just start (first 10 minutes free).
Kamera ve proje fotoğrafları yapay zekâyla üretildiği için her görselde "Görüntüler temsilîdir, yapay zekâyla üretildi." / "Images are illustrative and AI-generated." yazar.

## Uygulama içi ürünler (App Store'da hazır, 20 Ara)

- Abonelik grubu 22727899: Hoca aylık (atolyem_hoca_aylik, 6849643602), Usta aylık (atolyem_usta_aylik, 6849640448), Hoca yıllık (atolyem_hoca_yillik, 6849644768). Türkiye 349,99 / 499,99 / 2.999,99 TL; taban ABD 6,99 / 9,99 / 59,99 $; 175 ülke. İnceleme görseli `inceleme/abonelik-1.1.jpg`.
- Ek dakika (tüketilebilir, süresiz): atolyem_ek_10 (6849992574) 99,99 TL / 1,99 $, atolyem_ek_30 (6849992829) 249,99 TL / 4,99 $. İnceleme görselleri `inceleme/ek-dakika-10.jpg`, `inceleme/ek-dakika-30.jpg`.
- İlk abonelik yeni sürümle gönderilir: 1.1 sürüm sayfasında "In-App Purchases and Subscriptions" bölümünden beş ürün de eklenir.

## İnceleme notu (App Store, sürüm)

> Atölyem (named Willow Workshop on devices set to English) is a live AI craft teacher: it sees the user's crochet or knitting through the camera and talks them through it by voice. No account is needed; each device gets 10 free minutes of live lessons once. To start a lesson: on the main screen tap "Start" (Başla) > "Start lesson" (Derse başla) > "Call the teacher" (Hocayı çağır). Subscriptions: tap the minutes chip at the top right, or the settings button (Account and settings) > "Subscription options" (Abonelik seçenekleri). One-time extra minute packs (consumable, never expire) are on the same screen. "Your pattern" (Kendi desenin) reads a photo of a written pattern and turns it into a lesson; it is part of the Master plan, with one free try. In the US the app asks for the user's age range with the Declared Age Range API before the first live lesson; users under 13 cannot join live lessons. Purchases can be tested with a sandbox account; purchases use StoreKit through RevenueCat.

## Gönderim sırası (1.0.0 sonuçlanınca)

1. App Store Connect: uygulama bilgisine English (U.S.) ekle (ad "Willow Workshop: Crochet, Knit", alt başlık "Live AI teacher sees your work", gizlilik bağlantısı). 1.1.0 sürümünü aç; Türkçe ve İngilizce görselleri, yenilikler metnini, İngilizce açıklama ve anahtar sözcükleri gir; açıklamanın sonuna Kullanım koşulları bağlantısı (`abonelik-1.1-taslak.md` §3).
2. Ülkeler: Çin anakarası hariç hepsi (Çin yapay zekâ uygulamaları için lisans ister). AB için DSA tacir durumu, yaş derecelendirme anketi ve gizlilik etiketine "diğer kullanıcı içeriği" (Kendi desenin) bakılır.
3. iOS yapısı Mac 2'de (MARKETING_VERSION 1.1.0, otomatik imza declared-age-range yeteneğini içermeli, `-allowProvisioningUpdates`), Mirac'ın yazılı mesajıyla yüklenir, sürüme bağlanır; beş uygulama içi ürün sürüme eklenir.
4. Google Play: imzalı 1.1 AAB üretim kanalına; İngilizce (en-US) mağaza sayfası, aynı fiyatlar; abonelik ve ek dakika ürünleri; veri güvenliği formu güncellemesi.
5. Satış (`satis_acik=1`) 1.1 incelemeye gitmeden açılır: kapalıyken inceleme satın alma ekranını bulamaz (Apple 2.1). Mirac'ın 22.01 mesajı tüm ülkelerde satış açık gönderimi istiyor. Mağazadaki 1.0 bu ayarı okumaz.
